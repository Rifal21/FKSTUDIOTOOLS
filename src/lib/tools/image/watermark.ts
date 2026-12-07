import { anchorPoint, type Anchor, type Size } from './geometry.js';

export interface WatermarkOptions {
	text: string;
	/** Tinggi huruf sebagai persen dari lebar gambar. */
	sizePct: number;
	color: string;
	/** 0 sampai 1. */
	opacity: number;
	anchor: Anchor;
	/** Jarak dari tepi, persen dari lebar gambar. */
	marginPct: number;
	/** Ulang menyeluruh secara diagonal. */
	tile: boolean;
	/** Garis tepi kontras supaya terbaca di latar terang maupun gelap. */
	outline: boolean;
}

export const FONT_FAMILY =
	'"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';

export const fontPx = (area: Size, sizePct: number) => Math.max(8, (area.width * sizePct) / 100);

/** Titik pusat sel yang menutupi area bila diputar; relatif terhadap pusat area. */
export function tileGrid(area: Size, step: { x: number; y: number }): { x: number; y: number }[] {
	const reach = Math.hypot(area.width, area.height) / 2 + Math.max(step.x, step.y);
	const pts: { x: number; y: number }[] = [];
	let row = 0;
	for (let y = -reach; y <= reach; y += step.y, row++) {
		// Baris bergantian digeser setengah langkah supaya polanya tidak seperti kotak-kotak.
		const shift = row % 2 ? step.x / 2 : 0;
		for (let x = -reach + shift; x <= reach; x += step.x) pts.push({ x, y });
	}
	return pts;
}

/** Gambar watermark teks ke konteks. Dipakai sama persis untuk pratinjau dan hasil akhir. */
export function drawWatermark(ctx: CanvasRenderingContext2D, area: Size, o: WatermarkOptions) {
	const text = o.text.trim();
	if (!text) return;
	const px = fontPx(area, o.sizePct);
	ctx.save();
	ctx.font = `800 ${px}px ${FONT_FAMILY}`;
	ctx.textBaseline = 'alphabetic';
	ctx.globalAlpha = Math.min(1, Math.max(0, o.opacity));
	ctx.fillStyle = o.color;
	ctx.strokeStyle = isDark(o.color) ? '#ffffff' : '#000000';
	ctx.lineJoin = 'round';
	ctx.lineWidth = Math.max(1, px / 14);

	const paint = (x: number, y: number) => {
		if (o.outline) ctx.strokeText(text, x, y);
		ctx.fillText(text, x, y);
	};

	const w = ctx.measureText(text).width;
	if (o.tile) {
		ctx.translate(area.width / 2, area.height / 2);
		ctx.rotate((-30 * Math.PI) / 180);
		for (const p of tileGrid(area, { x: w * 1.7, y: px * 3.2 }))
			paint(p.x - w / 2, p.y + px * 0.35);
	} else {
		const margin = (area.width * o.marginPct) / 100;
		const at = anchorPoint(o.anchor, area, { width: w, height: px }, margin);
		paint(at.x, at.y + px * 0.8);
	}
	ctx.restore();
}

/** Terang atau gelap menurut luminans relatif; menentukan warna garis tepi. */
export function isDark(hex: string): boolean {
	const m = /^#?([0-9a-f]{6})$/i.exec(hex);
	if (!m) return false;
	const n = parseInt(m[1], 16);
	const lin = (c: number) => {
		const s = c / 255;
		return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
	};
	const l = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
	return l < 0.4;
}
