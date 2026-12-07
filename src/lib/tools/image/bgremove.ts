/**
 * Hapus latar belakang: bagian murni (tanpa DOM dan tanpa mesin ONNX) agar bisa diuji di Node.
 * Model segmentasi menghasilkan peta peluang "ini objek", lalu peta itu dijadikan kanal alpha.
 */

export type BgModelId = 'cepat' | 'teliti';

export interface BgModel {
	id: BgModelId;
	label: string;
	/** Penjelasan singkat untuk pengguna: kapan model ini dipilih. */
	hint: string;
	/** Alamat berkas ONNX pada revisi yang dikunci, sehingga isinya tidak bisa berubah diam-diam. */
	url: string;
	/** SHA-256 berkas di atas. Berkas yang tidak cocok ditolak. */
	sha256: string;
	bytes: number;
	/** Sisi persegi masukan model. */
	size: number;
	mean: [number, number, number];
	std: [number, number, number];
	/** U2-Net membagi piksel dengan nilai terbesar gambar sebelum dinormalisasi, IS-Net membagi 255. */
	scaleByMax: boolean;
	license: string;
	source: string;
}

export const BG_MODELS: Record<BgModelId, BgModel> = {
	cepat: {
		id: 'cepat',
		label: 'Cepat',
		hint: 'Unduhan kecil dan hasil dalam hitungan detik. Cocok untuk objek yang jelas terpisah dari latarnya.',
		url: 'https://huggingface.co/BritishWerewolf/U-2-Netp/resolve/7112208dbac3a3642496c8d54e2f0f9bb3dc1dc8/onnx/model.onnx',
		sha256: '309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8',
		bytes: 4_574_861,
		size: 320,
		mean: [0.485, 0.456, 0.406],
		std: [0.229, 0.224, 0.225],
		scaleByMax: true,
		license: 'Apache-2.0',
		source: 'U2-Netp (Xuebin Qin dkk.)'
	},
	teliti: {
		id: 'teliti',
		label: 'Teliti',
		hint: 'Tepi lebih rapi untuk rambut, bulu, dan latar ramai. Unduhan lebih besar dan lebih lambat.',
		url: 'https://huggingface.co/Ko033/isnet-general-use-onnx/resolve/5349b617911fd60c619b52f32e2b593517b78df3/onnx/model_quantized.onnx',
		sha256: '5039225b9a4ac3df55f185d24b7a92d640c86cc4747002d7f23351e394de03a6',
		bytes: 45_902_969,
		size: 1024,
		mean: [0.5, 0.5, 0.5],
		std: [1, 1, 1],
		scaleByMax: false,
		license: 'Apache-2.0',
		source: 'IS-Net general use (Xuebin Qin dkk.)'
	}
};

export const BG_MODEL_LIST = [BG_MODELS.cepat, BG_MODELS.teliti];

/** Batas piksel gambar masukan, agar kanvas tidak melebihi memori browser. */
export const MAX_PIXELS = 40_000_000;

/** Latar pengganti. null = transparan. */
export type Backdrop = [number, number, number] | null;

export interface BackdropPreset {
	id: string;
	label: string;
	color: string | null;
}

/** Merah dan biru adalah latar pas foto yang lazim dipakai di Indonesia. */
export const BACKDROP_PRESETS: BackdropPreset[] = [
	{ id: 'transparan', label: 'Transparan', color: null },
	{ id: 'putih', label: 'Putih', color: '#ffffff' },
	{ id: 'merah', label: 'Merah', color: '#d71920' },
	{ id: 'biru', label: 'Biru', color: '#1b4fd8' }
];

export function hexToRgb(hex: string): [number, number, number] {
	const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
	if (!m) throw new Error('Warna tidak dikenali. Pakai format #rrggbb.');
	const n = parseInt(m[1], 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Ubah piksel RGBA berukuran size x size menjadi tensor float32 berurutan CHW (kanal, tinggi, lebar),
 * sesuai normalisasi masing-masing model.
 */
export function toInput(
	rgba: Uint8ClampedArray,
	model: Pick<BgModel, 'size' | 'mean' | 'std' | 'scaleByMax'>
): Float32Array {
	const { size, mean, std, scaleByMax } = model;
	const n = size * size;
	if (rgba.length !== n * 4) {
		throw new Error(`Ukuran piksel tidak cocok: ${rgba.length} dari ${n * 4} yang diharapkan.`);
	}
	let max = 255;
	if (scaleByMax) {
		max = 1e-6;
		for (let i = 0; i < n; i++) {
			const o = i * 4;
			max = Math.max(max, rgba[o], rgba[o + 1], rgba[o + 2]);
		}
	}
	const out = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) {
		const o = i * 4;
		for (let c = 0; c < 3; c++) out[c * n + i] = (rgba[o + c] / max - mean[c]) / std[c];
	}
	return out;
}

/**
 * Peta keluaran model menjadi nilai 0..255. Rentangnya diregangkan per gambar (min-max), karena
 * keluaran mentah jarang memakai seluruh rentang 0..1 dan hasilnya akan tampak pudar.
 */
export function toMask(output: Float32Array): Uint8ClampedArray {
	let lo = Infinity;
	let hi = -Infinity;
	for (const v of output) {
		if (v < lo) lo = v;
		if (v > hi) hi = v;
	}
	if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
		throw new Error('Model mengembalikan nilai yang tidak valid.');
	}
	const out = new Uint8ClampedArray(output.length);
	// Keluaran datar (semua sama) berarti tidak ada objek yang ditemukan, bukan objek seluruh gambar.
	if (hi - lo < 1e-6) return out;
	const span = hi - lo;
	for (let i = 0; i < output.length; i++) out[i] = Math.round(((output[i] - lo) / span) * 255);
	return out;
}

/** Tulis mask ke kanal alpha piksel RGBA (ukuran sama), lalu kembalikan piksel itu. */
export function applyMask(rgba: Uint8ClampedArray, mask: Uint8ClampedArray, backdrop: Backdrop) {
	if (mask.length * 4 !== rgba.length) {
		throw new Error('Ukuran mask tidak sama dengan ukuran gambar.');
	}
	for (let i = 0; i < mask.length; i++) {
		const o = i * 4;
		const a = mask[i];
		if (!backdrop) {
			rgba[o + 3] = Math.round((rgba[o + 3] * a) / 255);
			continue;
		}
		// Campur warna objek dengan latar sesuai alpha. Alpha asli (gambar PNG berlubang) ikut dihitung.
		const k = (rgba[o + 3] * a) / (255 * 255);
		for (let c = 0; c < 3; c++) rgba[o + c] = Math.round(rgba[o + c] * k + backdrop[c] * (1 - k));
		rgba[o + 3] = 255;
	}
	return rgba;
}

/** Ada piksel yang cukup buram? Dipakai untuk memberi tahu bila tidak ada objek yang terdeteksi. */
export function coverage(mask: Uint8ClampedArray, threshold = 128): number {
	if (!mask.length) return 0;
	let n = 0;
	for (const v of mask) if (v >= threshold) n++;
	return n / mask.length;
}

/** Hex SHA-256 dari byte. Memakai SubtleCrypto yang ada di browser dan Node. */
export async function sha256Hex(data: ArrayBuffer | Uint8Array): Promise<string> {
	const subtle = globalThis.crypto?.subtle;
	if (!subtle) {
		throw new Error(
			'Peramban ini tidak menyediakan SubtleCrypto, jadi berkas model tidak bisa diperiksa keasliannya.'
		);
	}
	const buf = data instanceof Uint8Array ? data.slice().buffer : data;
	const digest = await subtle.digest('SHA-256', buf);
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Ukuran hasil bila gambar terlalu besar: null bila masih aman. */
export function tooLarge(width: number, height: number): string | null {
	if (width * height <= MAX_PIXELS) return null;
	const mp = Math.round((width * height) / 1_000_000);
	return `Gambar ${mp} megapiksel terlalu besar untuk diproses di browser (batas ${MAX_PIXELS / 1_000_000}). Perkecil dulu dengan Ubah Ukuran Gambar.`;
}
