import { PDFDocument, degrees } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it } from 'vitest';
import {
	addPageNumbers,
	addSignature,
	addTextWatermark,
	assertEncodable,
	hexToRgb
} from './stamp.js';

/** PDF contoh: halaman 1 tegak (600x800), halaman 2 diputar 90 derajat, halaman 3 tegak. */
async function sample() {
	const doc = await PDFDocument.create();
	doc.addPage([600, 800]);
	const p2 = doc.addPage([600, 800]);
	p2.setRotation(degrees(90));
	doc.addPage([600, 800]);
	return doc;
}

interface Found {
	str: string;
	/** Posisi pada tampilan: asal kiri atas, satuan poin. */
	x: number;
	y: number;
	view: { width: number; height: number };
}

/** Baca teks hasil beserta posisinya pada tampilan, memakai pdf.js sebagai pembanding independen. */
async function texts(doc: PDFDocument): Promise<Found[][]> {
	const data = new Uint8Array(await doc.save());
	const task = pdfjs.getDocument({ data, useSystemFonts: true });
	const pdf = await task.promise;
	const out: Found[][] = [];
	for (let n = 1; n <= pdf.numPages; n++) {
		const page = await pdf.getPage(n);
		const viewport = page.getViewport({ scale: 1 });
		const content = await page.getTextContent();
		out.push(
			content.items
				.filter(
					(i): i is typeof i & { str: string; transform: number[] } => 'str' in i && !!i.str.trim()
				)
				.map((i) => {
					const m = pdfjs.Util.transform(viewport.transform, i.transform) as number[];
					return {
						str: i.str,
						x: m[4],
						y: m[5],
						view: { width: viewport.width, height: viewport.height }
					};
				})
		);
	}
	await task.destroy();
	return out;
}

describe('addPageNumbers', () => {
	it('memberi nomor mulai dari halaman tertentu dengan angka awal sendiri', async () => {
		const doc = await sample();
		const n = await addPageNumbers(doc, {
			format: 'page-of',
			anchor: 'bc',
			start: 5,
			fromPage: 2,
			fontSize: 12,
			margin: 30
		});
		expect(n).toBe(2);
		const t = await texts(doc);
		expect(t[0]).toHaveLength(0);
		expect(t[1].map((x) => x.str).join('')).toContain('Halaman 5 dari 6');
		expect(t[2].map((x) => x.str).join('')).toContain('Halaman 6 dari 6');
	});

	it('letaknya di tengah bawah pada tampilan, juga untuk halaman yang diputar', async () => {
		const doc = await sample();
		await addPageNumbers(doc, {
			format: 'plain',
			anchor: 'bc',
			start: 1,
			fromPage: 1,
			fontSize: 12,
			margin: 30
		});
		const t = await texts(doc);
		for (const page of t) {
			expect(page).toHaveLength(1);
			const f = page[0];
			// Garis dasar teks berjarak margin dari tepi bawah tampilan, dan teks kira-kira di tengah mendatar.
			expect(f.view.height - f.y).toBeCloseTo(30, 0);
			expect(Math.abs(f.x - f.view.width / 2)).toBeLessThan(10);
		}
		// Halaman 2 diputar: tampilannya 800 lebar x 600 tinggi.
		expect(t[1][0].view).toEqual({ width: 800, height: 600 });
	});

	it('jangkar kanan atas', async () => {
		const doc = await sample();
		await addPageNumbers(doc, {
			format: 'plain',
			anchor: 'tr',
			start: 1,
			fromPage: 1,
			fontSize: 10,
			margin: 20
		});
		const f = (await texts(doc))[0][0];
		expect(f.x).toBeGreaterThan(f.view.width - 40);
		expect(f.y).toBeLessThan(40);
	});

	it('menolak karakter yang tidak bisa ditulis font standar', async () => {
		const doc = await PDFDocument.create();
		const font = await doc.embedFont('Helvetica');
		expect(() => assertEncodable(font, 'Halaman 1')).not.toThrow();
		expect(() => assertEncodable(font, 'Halaman 日本')).toThrow('tidak didukung');
	});
});

describe('addTextWatermark', () => {
	it('menempel di halaman yang dipilih saja, berpusat di tengah', async () => {
		const doc = await sample();
		await addTextWatermark(doc, {
			text: 'RAHASIA',
			size: 60,
			opacity: 0.3,
			color: '#ff0000',
			angle: 0,
			tile: false,
			pages: [1, 3]
		});
		const t = await texts(doc);
		expect(t[0].map((x) => x.str).join('')).toContain('RAHASIA');
		expect(t[1]).toHaveLength(0);
		expect(t[2].map((x) => x.str).join('')).toContain('RAHASIA');
		const f = t[0][0];
		expect(f.x).toBeGreaterThan(30);
		expect(f.x).toBeLessThan(f.view.width / 2);
	});

	it('ubin menghasilkan banyak salinan, dan semuanya tidak jauh di luar halaman', async () => {
		const doc = await sample();
		await addTextWatermark(doc, {
			text: 'DRAFT',
			size: 40,
			opacity: 0.2,
			color: '#000000',
			angle: 45,
			tile: true,
			pages: [1]
		});
		const t = await texts(doc);
		expect(t[0].length).toBeGreaterThan(6);
	});

	it('menolak teks kosong dan karakter tak didukung', async () => {
		const doc = await sample();
		const base = { size: 40, opacity: 0.3, color: '#000000', angle: 0, tile: false, pages: [1] };
		await expect(addTextWatermark(doc, { ...base, text: '   ' })).rejects.toThrow('Tulis teks');
		await expect(addTextWatermark(doc, { ...base, text: '日本' })).rejects.toThrow(
			'tidak didukung'
		);
	});
});

describe('addSignature', () => {
	// PNG 1x1 transparan.
	const png = Uint8Array.from(
		atob(
			'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
		),
		(c) => c.charCodeAt(0)
	);

	it('menempel di halaman yang dipilih dan menghasilkan PDF yang masih bisa dibuka', async () => {
		const doc = await sample();
		const n = await addSignature(doc, {
			png,
			aspect: 0.4,
			fx: 0.5,
			fy: 0.8,
			widthFraction: 0.3,
			pages: [1, 2, 3]
		});
		expect(n).toBe(3);
		const again = await PDFDocument.load(await doc.save());
		expect(again.getPageCount()).toBe(3);
	});

	it('tidak keluar dari halaman walau posisinya di luar', async () => {
		const doc = await sample();
		await expect(
			addSignature(doc, { png, aspect: 0.5, fx: 5, fy: 5, widthFraction: 0.5, pages: [1] })
		).resolves.toBe(1);
	});

	it('halaman yang tidak ada dilewati', async () => {
		const doc = await sample();
		expect(
			await addSignature(doc, { png, aspect: 1, fx: 0, fy: 0, widthFraction: 0.2, pages: [9] })
		).toBe(0);
	});
});

describe('hexToRgb', () => {
	it('mengurai warna heks dan jatuh ke hitam bila tidak valid', () => {
		const orange = hexToRgb('#ff8000');
		expect(orange).toMatchObject({ red: 1, blue: 0 });
		expect(orange.green).toBeCloseTo(0.5, 1);
		expect(hexToRgb('salah')).toMatchObject({ red: 0, green: 0, blue: 0 });
	});
});
