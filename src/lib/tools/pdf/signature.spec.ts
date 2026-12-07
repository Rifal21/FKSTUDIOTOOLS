import { describe, expect, it } from 'vitest';
import { fontCss, inkBounds, padBounds, whiteToAlpha } from './signature.js';

/** Gambar RGBA w x h, semuanya transparan, dengan titik tinta di posisi tertentu. */
function image(w: number, h: number, ink: [number, number][] = []) {
	const d = new Uint8ClampedArray(w * h * 4);
	for (const [x, y] of ink) d[(y * w + x) * 4 + 3] = 255;
	return d;
}

describe('inkBounds', () => {
	it('mengembalikan kotak yang memuat seluruh tinta', () => {
		const d = image(20, 10, [
			[3, 2],
			[12, 7],
			[8, 4]
		]);
		expect(inkBounds(d, 20, 10)).toEqual({ x: 3, y: 2, width: 10, height: 6 });
	});
	it('gambar kosong menghasilkan null', () => {
		expect(inkBounds(image(5, 5), 5, 5)).toBeNull();
	});
	it('alpha sangat tipis dianggap bukan tinta', () => {
		const d = image(4, 4);
		d[(1 * 4 + 1) * 4 + 3] = 3;
		expect(inkBounds(d, 4, 4)).toBeNull();
	});
	it('satu piksel menghasilkan kotak 1 x 1', () => {
		expect(inkBounds(image(6, 6, [[5, 5]]), 6, 6)).toEqual({ x: 5, y: 5, width: 1, height: 1 });
	});
});

describe('padBounds', () => {
	it('menambah ruang tetapi tidak keluar dari gambar', () => {
		expect(padBounds({ x: 3, y: 2, width: 10, height: 6 }, 4, 20, 10)).toEqual({
			x: 0,
			y: 0,
			width: 17,
			height: 10
		});
		expect(padBounds({ x: 8, y: 4, width: 2, height: 2 }, 1, 100, 100)).toEqual({
			x: 7,
			y: 3,
			width: 4,
			height: 4
		});
	});
});

describe('whiteToAlpha', () => {
	const px = (r: number, g: number, b: number) => new Uint8ClampedArray([r, g, b, 255]);

	it('putih menjadi transparan, tinta gelap tetap utuh', () => {
		const white = px(255, 255, 255);
		whiteToAlpha(white);
		expect(white[3]).toBe(0);
		const ink = px(10, 20, 40);
		whiteToAlpha(ink);
		expect(ink[3]).toBe(255);
	});
	it('abu-abu peralihan setengah transparan, bukan terpotong keras', () => {
		const mid = px(215, 215, 215);
		whiteToAlpha(mid, 235, 40);
		expect(mid[3]).toBeGreaterThan(0);
		expect(mid[3]).toBeLessThan(255);
	});
	it('warna RGB tidak diubah, hanya alpha', () => {
		const p = px(200, 100, 50);
		whiteToAlpha(p);
		expect(Array.from(p.slice(0, 3))).toEqual([200, 100, 50]);
	});
});

describe('fontCss', () => {
	it('mengisi ukuran dan jatuh ke font pertama bila id tidak dikenal', () => {
		expect(fontCss('serif', 48)).toContain('48px');
		expect(fontCss('tidak-ada', 30)).toContain('30px');
	});
});
