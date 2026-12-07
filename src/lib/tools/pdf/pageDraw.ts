import type { PDFPage } from 'pdf-lib';

/** Kotak halaman yang terlihat (CropBox atau MediaBox) dan putarannya, tanpa ketergantungan pada pdf-lib. */
export interface PageGeometry {
	x: number;
	y: number;
	width: number;
	height: number;
	/** Putaran tampilan searah jarum jam: 0, 90, 180, atau 270. */
	rotation: 0 | 90 | 180 | 270;
}

export function geometryOf(page: PDFPage): PageGeometry {
	const box = page.getCropBox();
	const r = (((Math.round(page.getRotation().angle / 90) * 90) % 360) + 360) % 360;
	return {
		x: box.x,
		y: box.y,
		width: box.width,
		height: box.height,
		rotation: r as PageGeometry['rotation']
	};
}

/** Ukuran halaman seperti yang dilihat pembaca (setelah diputar). */
export function visualSize(g: PageGeometry) {
	return g.rotation % 180
		? { width: g.height, height: g.width }
		: { width: g.width, height: g.height };
}

/**
 * Titik pada tampilan (asal di kiri bawah, satuan poin) ke koordinat asli halaman,
 * beserta sudut garis dasar teks pada koordinat asli. pdf-lib menggambar di koordinat asli,
 * jadi halaman yang diputar harus dipetakan atau tulisannya terbalik atau di tempat lain.
 */
export function toNative(
	g: PageGeometry,
	vx: number,
	vy: number
): { x: number; y: number; angle: number } {
	switch (g.rotation) {
		case 90:
			return { x: g.x + g.width - vy, y: g.y + vx, angle: 90 };
		case 180:
			return { x: g.x + g.width - vx, y: g.y + g.height - vy, angle: 180 };
		case 270:
			return { x: g.x + vy, y: g.y + g.height - vx, angle: 270 };
		default:
			return { x: g.x + vx, y: g.y + vy, angle: 0 };
	}
}

/** Titik awal teks yang berpusat pada (cx, cy) tampilan setelah diputar sebesar theta derajat. */
export function centeredTextOrigin(
	cx: number,
	cy: number,
	textWidth: number,
	capHeight: number,
	thetaDeg: number
) {
	const t = (thetaDeg * Math.PI) / 180;
	const ox = -textWidth / 2;
	const oy = -capHeight / 2;
	return {
		x: cx + ox * Math.cos(t) - oy * Math.sin(t),
		y: cy + ox * Math.sin(t) + oy * Math.cos(t)
	};
}

// ---------- Nomor halaman ----------

export type NumberFormat = 'plain' | 'page' | 'of' | 'page-of';

export const NUMBER_FORMATS: { id: NumberFormat; label: string }[] = [
	{ id: 'plain', label: '1' },
	{ id: 'page', label: 'Halaman 1' },
	{ id: 'of', label: '1 / 10' },
	{ id: 'page-of', label: 'Halaman 1 dari 10' }
];

export function pageNumberLabel(format: NumberFormat, n: number, total: number): string {
	switch (format) {
		case 'page':
			return `Halaman ${n}`;
		case 'of':
			return `${n} / ${total}`;
		case 'page-of':
			return `Halaman ${n} dari ${total}`;
		default:
			return String(n);
	}
}

export type FooterAnchor = 'tl' | 'tc' | 'tr' | 'bl' | 'bc' | 'br';

/** Posisi kiri-bawah teks pada tampilan untuk jangkar atas atau bawah. */
export function footerPoint(
	anchor: FooterAnchor,
	view: { width: number; height: number },
	textWidth: number,
	fontSize: number,
	margin: number
) {
	const x =
		anchor[1] === 'l'
			? margin
			: anchor[1] === 'r'
				? view.width - textWidth - margin
				: (view.width - textWidth) / 2;
	const y = anchor[0] === 'b' ? margin : view.height - margin - fontSize;
	return { x, y };
}
