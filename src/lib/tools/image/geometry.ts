/** Hitungan geometri murni untuk tool gambar: ubah ukuran, potong, putar, dan penempatan watermark. */

export interface Size {
	width: number;
	height: number;
}

export interface Rect extends Size {
	x: number;
	y: number;
}

/** Batas aman canvas browser: sisi terpanjang dan jumlah piksel total. */
export const MAX_SIDE = 16384;
export const MAX_PIXELS = 100_000_000;

// ---------- Ubah ukuran ----------

export type ResizeMode = 'width' | 'height' | 'percent' | 'box';
export type BoxFit = 'contain' | 'cover' | 'stretch';

export interface ResizeSpec {
	mode: ResizeMode;
	width: number;
	height: number;
	percent: number;
	/** Hanya dipakai pada mode "box". */
	fit: BoxFit;
	/** Gambar yang sudah lebih kecil dari target dibiarkan, tidak diperbesar. */
	noUpscale: boolean;
}

export interface ResizePlan {
	/** Ukuran kanvas hasil. */
	out: Size;
	/** Bagian gambar asal yang digambar (seluruh gambar kecuali mode "cover"). */
	src: Rect;
}

const positive = (n: number) => Number.isFinite(n) && n > 0;
const whole = (n: number) => Math.max(1, Math.round(n));

export function planResize(src: Size, spec: ResizeSpec): ResizePlan {
	const full: Rect = { x: 0, y: 0, width: src.width, height: src.height };
	let out: Size;

	if (spec.mode === 'width') {
		if (!positive(spec.width)) throw new Error('Isi lebar lebih dari 0.');
		const f = spec.noUpscale ? Math.min(1, spec.width / src.width) : spec.width / src.width;
		out = { width: whole(src.width * f), height: whole(src.height * f) };
	} else if (spec.mode === 'height') {
		if (!positive(spec.height)) throw new Error('Isi tinggi lebih dari 0.');
		const f = spec.noUpscale ? Math.min(1, spec.height / src.height) : spec.height / src.height;
		out = { width: whole(src.width * f), height: whole(src.height * f) };
	} else if (spec.mode === 'percent') {
		if (!positive(spec.percent)) throw new Error('Isi persen lebih dari 0.');
		const f = spec.noUpscale ? Math.min(1, spec.percent / 100) : spec.percent / 100;
		out = { width: whole(src.width * f), height: whole(src.height * f) };
	} else {
		if (!positive(spec.width) || !positive(spec.height)) {
			throw new Error('Isi lebar dan tinggi lebih dari 0.');
		}
		// Kotak target diperkecil bersama (rasionya tetap) bila tidak boleh memperbesar.
		const k = spec.noUpscale ? Math.min(1, src.width / spec.width, src.height / spec.height) : 1;
		const bw = spec.width * k;
		const bh = spec.height * k;
		if (spec.fit === 'contain') {
			const f = Math.min(bw / src.width, bh / src.height);
			out = { width: whole(src.width * f), height: whole(src.height * f) };
		} else if (spec.fit === 'stretch') {
			out = { width: whole(bw), height: whole(bh) };
		} else {
			out = { width: whole(bw), height: whole(bh) };
			const boxRatio = bw / bh;
			const srcRatio = src.width / src.height;
			if (srcRatio > boxRatio) {
				const w = src.height * boxRatio;
				return checked({
					out,
					src: { x: (src.width - w) / 2, y: 0, width: w, height: src.height }
				});
			}
			const h = src.width / boxRatio;
			return checked({ out, src: { x: 0, y: (src.height - h) / 2, width: src.width, height: h } });
		}
	}
	return checked({ out, src: full });
}

function checked(plan: ResizePlan): ResizePlan {
	const { width, height } = plan.out;
	if (width > MAX_SIDE || height > MAX_SIDE || width * height > MAX_PIXELS) {
		throw new Error(
			`Ukuran hasil ${width} x ${height} piksel terlalu besar untuk browser. Pilih ukuran yang lebih kecil.`
		);
	}
	return plan;
}

// ---------- Potong ----------

export type Handle = 'nw' | 'ne' | 'se' | 'sw' | 'n' | 'e' | 's' | 'w';

export function clampRect(r: Rect, bounds: Size, min = 1): Rect {
	const width = Math.min(bounds.width, Math.max(min, Math.round(r.width)));
	const height = Math.min(bounds.height, Math.max(min, Math.round(r.height)));
	const x = Math.min(bounds.width - width, Math.max(0, Math.round(r.x)));
	const y = Math.min(bounds.height - height, Math.max(0, Math.round(r.y)));
	return { x, y, width, height };
}

/** Persegi terbesar dengan rasio tertentu, di tengah gambar. */
export function rectForRatio(bounds: Size, ratio: number): Rect {
	let width = bounds.width;
	let height = width / ratio;
	if (height > bounds.height) {
		height = bounds.height;
		width = height * ratio;
	}
	return clampRect(
		{ x: (bounds.width - width) / 2, y: (bounds.height - height) / 2, width, height },
		bounds
	);
}

export function moveRect(start: Rect, dx: number, dy: number, bounds: Size): Rect {
	return clampRect({ ...start, x: start.x + dx, y: start.y + dy }, bounds);
}

/**
 * Ubah ukuran dengan menggeser satu gagang. Dengan rasio terkunci hanya gagang sudut yang
 * berarti: sudut seberangnya tetap, sisi yang menjauh dibatasi oleh tepi gambar.
 */
export function resizeRect(
	start: Rect,
	handle: Handle,
	dx: number,
	dy: number,
	bounds: Size,
	ratio: number | null,
	min = 8
): Rect {
	const right = start.x + start.width;
	const bottom = start.y + start.height;
	let l = start.x;
	let t = start.y;
	let r = right;
	let b = bottom;

	if (ratio && handle.length === 2) {
		// Sudut seberang menjadi jangkar.
		const ax = handle.includes('w') ? right : start.x;
		const ay = handle.includes('n') ? bottom : start.y;
		const dirX = handle.includes('w') ? -1 : 1;
		const dirY = handle.includes('n') ? -1 : 1;
		const maxW = Math.min(
			dirX > 0 ? bounds.width - ax : ax,
			(dirY > 0 ? bounds.height - ay : ay) * ratio
		);
		const wantW = start.width + dirX * dx;
		const wantH = (start.height + dirY * dy) * ratio;
		const w = Math.max(min, Math.min(maxW, Math.max(wantW, wantH)));
		const h = w / ratio;
		const nx = dirX > 0 ? ax : ax - w;
		const ny = dirY > 0 ? ay : ay - h;
		return clampRect({ x: nx, y: ny, width: w, height: h }, bounds, min);
	}

	if (handle.includes('w')) l = Math.min(r - min, Math.max(0, start.x + dx));
	if (handle.includes('e')) r = Math.max(l + min, Math.min(bounds.width, right + dx));
	if (handle.includes('n')) t = Math.min(b - min, Math.max(0, start.y + dy));
	if (handle.includes('s')) b = Math.max(t + min, Math.min(bounds.height, bottom + dy));
	return clampRect({ x: l, y: t, width: r - l, height: b - t }, bounds, min);
}

export interface RatioPreset {
	id: string;
	label: string;
	/** null = bebas. */
	ratio: number | null;
	/** Ukuran cetak dalam cm (lebar, tinggi), untuk pas foto. */
	cm?: [number, number];
}

/** Piksel untuk ukuran cetak pada resolusi tertentu (300 dpi = standar cetak foto). */
export function printPixels(cm: [number, number], dpi = 300): Size {
	return { width: Math.round((cm[0] / 2.54) * dpi), height: Math.round((cm[1] / 2.54) * dpi) };
}

export const RATIO_PRESETS: RatioPreset[] = [
	{ id: 'free', label: 'Bebas', ratio: null },
	{ id: '1-1', label: '1:1 (persegi)', ratio: 1 },
	{ id: '4-3', label: '4:3', ratio: 4 / 3 },
	{ id: '3-2', label: '3:2', ratio: 3 / 2 },
	{ id: '16-9', label: '16:9', ratio: 16 / 9 },
	{ id: '9-16', label: '9:16 (cerita)', ratio: 9 / 16 },
	{ id: 'pas-2x3', label: 'Pas foto 2x3', ratio: 2 / 3, cm: [2, 3] },
	{ id: 'pas-3x4', label: 'Pas foto 3x4', ratio: 3 / 4, cm: [3, 4] },
	{ id: 'pas-4x6', label: 'Pas foto 4x6', ratio: 4 / 6, cm: [4, 6] }
];

// ---------- Putar dan balik ----------

export interface Orientation {
	/** Putaran searah jarum jam, kelipatan 90 derajat. */
	turns: 0 | 1 | 2 | 3;
	flipH: boolean;
	flipV: boolean;
}

export const NO_CHANGE: Orientation = { turns: 0, flipH: false, flipV: false };

export const isChanged = (o: Orientation) => o.turns !== 0 || o.flipH || o.flipV;

export function orientedSize(size: Size, o: Orientation): Size {
	return o.turns % 2 ? { width: size.height, height: size.width } : { ...size };
}

/** Matriks untuk ctx.setTransform: menggambar gambar asal ke kanvas yang sudah diputar. */
export function orientationMatrix(
	size: Size,
	o: Orientation
): [number, number, number, number, number, number] {
	const out = orientedSize(size, o);
	const cos = [1, 0, -1, 0][o.turns];
	const sin = [0, 1, 0, -1][o.turns];
	const sx = o.flipH ? -1 : 1;
	const sy = o.flipV ? -1 : 1;
	const a = cos * sx;
	const b = sin * sx;
	const c = -sin * sy;
	const d = cos * sy;
	const e = out.width / 2 - (a * size.width) / 2 - (c * size.height) / 2;
	const f = out.height / 2 - (b * size.width) / 2 - (d * size.height) / 2;
	return [a, b, c, d, e, f];
}

/** Gabungkan satu langkah pengguna ke orientasi yang sudah ada. */
export function turn(o: Orientation, step: 1 | 3 | 2): Orientation {
	return { ...o, turns: ((o.turns + step) % 4) as Orientation['turns'] };
}

// ---------- Watermark ----------

export type Anchor = 'tl' | 'tc' | 'tr' | 'ml' | 'mc' | 'mr' | 'bl' | 'bc' | 'br';

export const ANCHORS: { id: Anchor; label: string }[] = [
	{ id: 'tl', label: 'Kiri atas' },
	{ id: 'tc', label: 'Tengah atas' },
	{ id: 'tr', label: 'Kanan atas' },
	{ id: 'ml', label: 'Kiri tengah' },
	{ id: 'mc', label: 'Tengah' },
	{ id: 'mr', label: 'Kanan tengah' },
	{ id: 'bl', label: 'Kiri bawah' },
	{ id: 'bc', label: 'Tengah bawah' },
	{ id: 'br', label: 'Kanan bawah' }
];

/** Pojok kiri atas kotak berukuran box bila ditempel pada titik jangkar di dalam area. */
export function anchorPoint(
	anchor: Anchor,
	area: Size,
	box: Size,
	margin: number
): { x: number; y: number } {
	const col = anchor[1];
	const row = anchor[0];
	const x =
		col === 'l'
			? margin
			: col === 'r'
				? area.width - box.width - margin
				: (area.width - box.width) / 2;
	const y =
		row === 't'
			? margin
			: row === 'b'
				? area.height - box.height - margin
				: (area.height - box.height) / 2;
	return { x, y };
}

// ---------- Kompres ke ukuran target ----------

/**
 * Cari kualitas tertinggi yang hasilnya tidak melebihi targetBytes (pencarian biner).
 * Mengasumsikan ukuran naik seiring kualitas, yang berlaku untuk JPG dan WebP.
 */
export async function searchQuality(
	sizeAt: (quality: number) => Promise<number>,
	targetBytes: number,
	range: { min?: number; max?: number; steps?: number } = {}
): Promise<{ quality: number; bytes: number; reached: boolean }> {
	let lo = range.min ?? 0.1;
	let hi = range.max ?? 0.95;
	const steps = range.steps ?? 7;
	const atHi = await sizeAt(hi);
	if (atHi <= targetBytes) return { quality: hi, bytes: atHi, reached: true };
	const atLo = await sizeAt(lo);
	if (atLo > targetBytes) return { quality: lo, bytes: atLo, reached: false };
	let best = { quality: lo, bytes: atLo };
	for (let i = 0; i < steps; i++) {
		const mid = (lo + hi) / 2;
		const bytes = await sizeAt(mid);
		if (bytes <= targetBytes) {
			best = { quality: mid, bytes };
			lo = mid;
		} else {
			hi = mid;
		}
	}
	return { ...best, reached: true };
}
