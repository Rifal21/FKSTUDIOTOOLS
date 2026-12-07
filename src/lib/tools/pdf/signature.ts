/** Pengolahan piksel tanda tangan. Fungsi murni di atas data RGBA supaya bisa diuji tanpa kanvas. */

export interface Bounds {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** Kotak terkecil yang memuat piksel tidak transparan, atau null bila gambar kosong. */
export function inkBounds(
	rgba: Uint8ClampedArray,
	width: number,
	height: number,
	minAlpha = 8
): Bounds | null {
	let minX = width;
	let minY = height;
	let maxX = -1;
	let maxY = -1;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			if (rgba[(y * width + x) * 4 + 3] >= minAlpha) {
				if (x < minX) minX = x;
				if (x > maxX) maxX = x;
				if (y < minY) minY = y;
				if (y > maxY) maxY = y;
			}
		}
	}
	if (maxX < 0) return null;
	return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/** Tambah ruang di sekeliling kotak tetapi tetap di dalam gambar. */
export function padBounds(b: Bounds, pad: number, width: number, height: number): Bounds {
	const x = Math.max(0, b.x - pad);
	const y = Math.max(0, b.y - pad);
	return {
		x,
		y,
		width: Math.min(width, b.x + b.width + pad) - x,
		height: Math.min(height, b.y + b.height + pad) - y
	};
}

/**
 * Jadikan piksel terang transparan, dengan peralihan halus agar tepi tinta tidak bergerigi.
 * Berguna untuk foto tanda tangan di kertas putih. Mengubah data di tempat.
 */
export function whiteToAlpha(rgba: Uint8ClampedArray, threshold = 235, soft = 40): void {
	for (let i = 0; i < rgba.length; i += 4) {
		const lum = 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2];
		const keep = lum >= threshold ? 0 : lum <= threshold - soft ? 1 : (threshold - lum) / soft;
		rgba[i + 3] = Math.round(rgba[i + 3] * keep);
	}
}

export const SIGNATURE_FONTS: { id: string; label: string; css: string }[] = [
	{
		id: 'script',
		label: 'Tulisan tangan',
		css: 'italic 400 {px}px "Segoe Script", "Brush Script MT", "URW Chancery L", "Z003", cursive'
	},
	{
		id: 'serif',
		label: 'Serif miring',
		css: 'italic 400 {px}px Georgia, "Times New Roman", serif'
	},
	{
		id: 'sans',
		label: 'Sans tegas',
		css: 'italic 700 {px}px "Plus Jakarta Sans Variable", sans-serif'
	}
];

export const fontCss = (id: string, px: number) =>
	(SIGNATURE_FONTS.find((f) => f.id === id) ?? SIGNATURE_FONTS[0]).css.replace('{px}', String(px));
