import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib';
import { tileGrid } from '../image/watermark.js';
import {
	centeredTextOrigin,
	footerPoint,
	geometryOf,
	pageNumberLabel,
	toNative,
	visualSize,
	type FooterAnchor,
	type NumberFormat
} from './pageDraw.js';

export function hexToRgb(hex: string) {
	const m = /^#?([0-9a-f]{6})$/i.exec(hex);
	const n = m ? parseInt(m[1], 16) : 0;
	return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Font standar PDF hanya memuat huruf Latin; tolak teks yang tidak bisa ditulis daripada merusak PDF. */
export function assertEncodable(font: PDFFont, text: string) {
	try {
		font.widthOfTextAtSize(text, 10);
	} catch (e) {
		throw new Error(
			'Teks berisi karakter yang tidak didukung (hanya huruf Latin dan tanda baca umum). Hapus karakter khusus atau emoji.',
			{ cause: e }
		);
	}
}

// ---------- Nomor halaman ----------

export interface NumberOptions {
	format: NumberFormat;
	anchor: FooterAnchor;
	/** Angka pada halaman pertama yang diberi nomor. */
	start: number;
	/** Halaman (basis 1) tempat penomoran dimulai. */
	fromPage: number;
	fontSize: number;
	margin: number;
}

export async function addPageNumbers(doc: PDFDocument, o: NumberOptions): Promise<number> {
	const pages = doc.getPages();
	const from = Math.min(Math.max(1, Math.floor(o.fromPage)), pages.length);
	const count = pages.length - from + 1;
	const last = o.start + count - 1;
	const font = await doc.embedFont(StandardFonts.Helvetica);
	assertEncodable(font, pageNumberLabel(o.format, last, last));

	for (let i = from - 1; i < pages.length; i++) {
		const page = pages[i];
		const n = o.start + (i - (from - 1));
		const label = pageNumberLabel(o.format, n, last);
		const geo = geometryOf(page);
		const view = visualSize(geo);
		const w = font.widthOfTextAtSize(label, o.fontSize);
		const at = footerPoint(o.anchor, view, w, o.fontSize, o.margin);
		const native = toNative(geo, at.x, at.y);
		page.drawText(label, {
			x: native.x,
			y: native.y,
			size: o.fontSize,
			font,
			color: rgb(0.2, 0.2, 0.2),
			rotate: degrees(native.angle)
		});
	}
	return count;
}

// ---------- Watermark teks ----------

export interface WatermarkTextOptions {
	text: string;
	size: number;
	/** 0 sampai 1. */
	opacity: number;
	color: string;
	/** Sudut pada tampilan, derajat berlawanan arah jarum jam (45 = naik ke kanan). */
	angle: number;
	tile: boolean;
	/** Halaman (basis 1) yang diberi watermark. */
	pages: number[];
}

export async function addTextWatermark(doc: PDFDocument, o: WatermarkTextOptions): Promise<number> {
	const text = o.text.trim();
	if (!text) throw new Error('Tulis teks watermark dulu.');
	const font = await doc.embedFont(StandardFonts.HelveticaBold);
	assertEncodable(font, text);
	const tw = font.widthOfTextAtSize(text, o.size);
	const cap = o.size * 0.72;
	const color = hexToRgb(o.color);
	const all = doc.getPages();

	for (const n of o.pages) {
		const page = all[n - 1];
		if (!page) continue;
		const geo = geometryOf(page);
		const view = visualSize(geo);
		const cx = view.width / 2;
		const cy = view.height / 2;
		const spots = o.tile
			? tileGrid(view, { x: tw * 1.6, y: o.size * 3 }).map((p) => {
					const t = (o.angle * Math.PI) / 180;
					return centeredTextOrigin(
						cx + p.x * Math.cos(t) - p.y * Math.sin(t),
						cy + p.x * Math.sin(t) + p.y * Math.cos(t),
						tw,
						cap,
						o.angle
					);
				})
			: [centeredTextOrigin(cx, cy, tw, cap, o.angle)];
		for (const s of spots) {
			// Lewati sel yang seluruhnya di luar halaman agar berkas tidak membengkak.
			const reach = tw + o.size;
			if (s.x < -reach || s.x > view.width + reach || s.y < -reach || s.y > view.height + reach)
				continue;
			const native = toNative(geo, s.x, s.y);
			page.drawText(text, {
				x: native.x,
				y: native.y,
				size: o.size,
				font,
				color,
				opacity: o.opacity,
				rotate: degrees(native.angle + o.angle)
			});
		}
	}
	return o.pages.length;
}

// ---------- Tanda tangan gambar ----------

export interface SignatureOptions {
	png: Uint8Array;
	/** Tinggi dibagi lebar gambar tanda tangan. */
	aspect: number;
	/** Pojok kiri atas sebagai pecahan lebar dan tinggi halaman yang terlihat. */
	fx: number;
	fy: number;
	/** Lebar tanda tangan sebagai pecahan lebar halaman. */
	widthFraction: number;
	pages: number[];
}

export async function addSignature(doc: PDFDocument, o: SignatureOptions): Promise<number> {
	const img = await doc.embedPng(o.png);
	const all = doc.getPages();
	let done = 0;
	for (const n of o.pages) {
		const page: PDFPage | undefined = all[n - 1];
		if (!page) continue;
		const geo = geometryOf(page);
		const view = visualSize(geo);
		const w = o.widthFraction * view.width;
		const h = w * o.aspect;
		const vx = Math.min(Math.max(0, o.fx * view.width), view.width - w);
		const vyTop = Math.min(Math.max(0, o.fy * view.height), view.height - h);
		const native = toNative(geo, vx, view.height - vyTop - h);
		page.drawImage(img, {
			x: native.x,
			y: native.y,
			width: w,
			height: h,
			rotate: degrees(native.angle)
		});
		done++;
	}
	return done;
}
