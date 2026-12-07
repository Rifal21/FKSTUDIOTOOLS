/** Deteksi aplikasi desktop (Tauri) dan jembatan ke perintah native. Hanya dipanggil di browser. */

export function isDesktop(): boolean {
	return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export interface EngineStatus {
	id: string;
	name: string;
	found: boolean;
	path: string | null;
	version: string | null;
	install: string;
}

export interface OutputItem {
	path: string;
	bytes_in: number;
	bytes_out: number;
}

export interface ItemError {
	input: string;
	message: string;
}

/** Hasil semua tool desktop: satu file untuk tool tunggal, banyak untuk tool batch. */
export interface JobResult {
	outputs: OutputItem[];
	errors: ItemError[];
	/** Catatan bukan galat dari program, mis. "berkas ini diperbaiki". */
	notes?: string[];
}

/** Pesan dari sisi Rust saat pengguna membatalkan; bukan kegagalan. */
export const CANCELLED = 'Proses dibatalkan.';

export const newJobId = () => crypto.randomUUID();

export async function invokeNative<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
	const { invoke } = await import('@tauri-apps/api/core');
	try {
		return await invoke<T>(cmd, args);
	} catch (e) {
		// Perintah native mengembalikan pesan berbahasa Indonesia sebagai string.
		throw new Error(typeof e === 'string' ? e : 'Perintah gagal dijalankan.', { cause: e });
	}
}

/**
 * Versi dari program sistem berupa baris panjang (hak cipta, opsi build, URL). Untuk tampilan
 * cukup nama dan nomor versinya, mis. "ImageMagick 7.1.2-36".
 */
export function shortVersion(raw: string | null | undefined): string {
	if (!raw) return '';
	return (
		raw
			.split('\n')[0]
			.replace(/^Version:\s*/i, '')
			.replace(/\s+https?:\/\/\S+/g, '')
			.replace(/\s+Copyright.*$/i, '')
			.replace(/\s+Q\d+.*$/, '')
			.replace(/\s+\d+\(Build:[^)]*\)/, '')
			.replace(/\s+x86_64.*$/, '')
			.trim() || raw.trim()
	);
}

let engineCache: Promise<EngineStatus[]> | null = null;

/** Status program sistem. Hasilnya disimpan selama aplikasi terbuka; `fresh` memeriksa ulang. */
export function listEngines(fresh = false): Promise<EngineStatus[]> {
	if (fresh || !engineCache) {
		engineCache = invokeNative<EngineStatus[]>('engines').catch((e) => {
			engineCache = null;
			throw e;
		});
	}
	return engineCache;
}

export const cancelJob = (id: string) => invokeNative<void>('cancel_job', { id });

/** Dengarkan persentase progres satu pekerjaan. Mengembalikan fungsi untuk berhenti mendengarkan. */
export async function onProgress(
	jobId: string,
	cb: (percent: number) => void
): Promise<() => void> {
	const { listen } = await import('@tauri-apps/api/event');
	return listen<{ id: string; percent: number }>('job-progress', (e) => {
		if (e.payload.id === jobId) cb(e.payload.percent);
	});
}

/** Dialog pilih file milik sistem; daftar kosong bila dibatalkan. */
export async function pickFiles(
	extensions: string[],
	title: string,
	multiple: boolean
): Promise<string[]> {
	const { open } = await import('@tauri-apps/plugin-dialog');
	const picked = await open({
		multiple,
		directory: false,
		title,
		filters: [{ name: 'File yang didukung', extensions }]
	});
	if (typeof picked === 'string') return [picked];
	return Array.isArray(picked) ? picked : [];
}

export async function pickFolder(title: string): Promise<string | null> {
	const { open } = await import('@tauri-apps/plugin-dialog');
	const picked = await open({ multiple: false, directory: true, title });
	return typeof picked === 'string' ? picked : null;
}

/** Dialog simpan; mengembalikan jalur tujuan atau null bila dibatalkan. */
export async function pickSavePath(
	defaultPath: string,
	ext: string,
	title: string
): Promise<string | null> {
	const { save } = await import('@tauri-apps/plugin-dialog');
	return save({ title, defaultPath, filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
}

export function baseName(path: string): string {
	return path.split(/[\\/]/).pop() ?? path;
}

export function dirName(path: string): string {
	const i = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'));
	return i > 0 ? path.slice(0, i) : '';
}

export function joinPath(dir: string, name: string): string {
	if (!dir) return name;
	const sep = dir.includes('\\') && !dir.includes('/') ? '\\' : '/';
	return `${dir}${sep}${name}`;
}

export function extOf(path: string): string {
	const name = baseName(path);
	const dot = name.lastIndexOf('.');
	return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

export function swapExtension(name: string, ext: string, suffix = ''): string {
	const dot = name.lastIndexOf('.');
	return `${dot > 0 ? name.slice(0, dot) : name}${suffix}.${ext}`;
}

/** Kalimat hasil kompresi yang jujur, termasuk saat file tidak mengecil. */
export function describeSavings(before: number, after: number): string {
	if (before <= 0) return '';
	if (after >= before) return 'Ukuran tidak berkurang. File ini sudah cukup padat.';
	const pct = Math.round((1 - after / before) * 100);
	return `Ukuran turun ${pct}%.`;
}

/** Ringkasan hasil: jumlah berhasil dan gagal, dalam kalimat biasa. */
export function describeResult(r: JobResult, noun = 'file'): string {
	const ok = r.outputs.length;
	const bad = r.errors.length;
	if (!ok && bad) return `Tidak ada ${noun} yang berhasil diproses.`;
	if (bad) return `${ok} ${noun} berhasil, ${bad} gagal.`;
	return `${ok} ${noun} tersimpan.`;
}
