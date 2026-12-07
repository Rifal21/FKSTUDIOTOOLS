import { sha256Hex, type BgModel } from './bgremove.js';

const CACHE_NAME = 'fk-bgmodel-v1';

export interface ModelLoad {
	bytes: Uint8Array;
	fromCache: boolean;
}

export interface LoadOptions {
	signal?: AbortSignal;
	/** Dipanggil saat unduhan berjalan. total = 0 bila server tidak menyebut ukurannya. */
	onProgress?: (received: number, total: number) => void;
}

async function openCache(): Promise<Cache | null> {
	try {
		return typeof caches === 'undefined' ? null : await caches.open(CACHE_NAME);
	} catch {
		// Mode privat atau konteks tidak aman: model diunduh ulang tiap kali, tapi tetap jalan.
		return null;
	}
}

async function verified(model: BgModel, bytes: Uint8Array): Promise<boolean> {
	return bytes.length === model.bytes && (await sha256Hex(bytes)) === model.sha256;
}

async function download(model: BgModel, opts: LoadOptions): Promise<Uint8Array> {
	let res: Response;
	try {
		res = await fetch(model.url, {
			signal: opts.signal,
			credentials: 'omit',
			referrerPolicy: 'no-referrer'
		});
	} catch (e) {
		if (opts.signal?.aborted) throw e;
		throw new Error(
			'Model tidak bisa diunduh. Periksa koneksi internet, lalu coba lagi. Setelah terunduh sekali, model tersimpan di perangkat.',
			{ cause: e }
		);
	}
	if (!res.ok) throw new Error(`Server model menjawab ${res.status}. Coba lagi sebentar lagi.`);

	const total = Number(res.headers.get('content-length')) || model.bytes;
	if (!res.body) {
		const all = new Uint8Array(await res.arrayBuffer());
		opts.onProgress?.(all.length, total);
		return all;
	}
	const chunks: Uint8Array[] = [];
	let received = 0;
	const reader = res.body.getReader();
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		chunks.push(value);
		received += value.length;
		opts.onProgress?.(received, total);
	}
	const out = new Uint8Array(received);
	let at = 0;
	for (const c of chunks) {
		out.set(c, at);
		at += c.length;
	}
	return out;
}

/**
 * Ambil berkas model: dari penyimpanan perangkat bila sudah ada, kalau belum unduh sekali.
 * Setiap berkas diperiksa SHA-256-nya, jadi berkas rusak atau diganti tidak akan dijalankan.
 */
export async function loadModelBytes(model: BgModel, opts: LoadOptions = {}): Promise<ModelLoad> {
	const cache = await openCache();
	if (cache) {
		const hit = await cache.match(model.url);
		if (hit) {
			const bytes = new Uint8Array(await hit.arrayBuffer());
			if (await verified(model, bytes)) {
				opts.onProgress?.(bytes.length, bytes.length);
				return { bytes, fromCache: true };
			}
			await cache.delete(model.url);
		}
	}

	const bytes = await download(model, opts);
	if (!(await verified(model, bytes))) {
		throw new Error(
			'Berkas model yang terunduh tidak cocok dengan yang diharapkan, jadi tidak dipakai. Coba lagi nanti.'
		);
	}
	if (cache) {
		try {
			await cache.put(model.url, new Response(bytes.slice().buffer));
		} catch {
			// Kuota penuh: abaikan, model tetap bisa dipakai kali ini.
		}
	}
	return { bytes, fromCache: false };
}

/** Hapus model tersimpan, mis. untuk melepas ruang. */
export async function clearModelCache(): Promise<boolean> {
	try {
		return typeof caches === 'undefined' ? false : await caches.delete(CACHE_NAME);
	} catch {
		return false;
	}
}

/** Sudah tersimpan di perangkat? Tidak memeriksa hash, hanya keberadaan. */
export async function isModelCached(model: BgModel): Promise<boolean> {
	const cache = await openCache();
	return cache ? !!(await cache.match(model.url)) : false;
}
