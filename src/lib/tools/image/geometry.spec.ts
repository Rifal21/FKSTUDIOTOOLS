import { describe, expect, it } from 'vitest';
import {
	anchorPoint,
	clampRect,
	moveRect,
	orientationMatrix,
	orientedSize,
	planResize,
	printPixels,
	RATIO_PRESETS,
	rectForRatio,
	resizeRect,
	searchQuality,
	turn,
	NO_CHANGE,
	type ResizeSpec
} from './geometry.js';

const spec = (o: Partial<ResizeSpec>): ResizeSpec => ({
	mode: 'width',
	width: 0,
	height: 0,
	percent: 100,
	fit: 'contain',
	noUpscale: false,
	...o
});

const photo = { width: 4000, height: 3000 };

describe('planResize', () => {
	it('lebar saja: tinggi mengikuti rasio', () => {
		expect(planResize(photo, spec({ mode: 'width', width: 1000 })).out).toEqual({
			width: 1000,
			height: 750
		});
	});
	it('tinggi saja: lebar mengikuti rasio', () => {
		expect(planResize(photo, spec({ mode: 'height', height: 600 })).out).toEqual({
			width: 800,
			height: 600
		});
	});
	it('persen mengecil dan membesar', () => {
		expect(planResize(photo, spec({ mode: 'percent', percent: 25 })).out).toEqual({
			width: 1000,
			height: 750
		});
		expect(
			planResize({ width: 100, height: 50 }, spec({ mode: 'percent', percent: 200 })).out
		).toEqual({
			width: 200,
			height: 100
		});
	});
	it('"jangan perbesar" membiarkan gambar yang sudah kecil', () => {
		const small = { width: 300, height: 200 };
		expect(planResize(small, spec({ mode: 'width', width: 1000, noUpscale: true })).out).toEqual(
			small
		);
		expect(planResize(small, spec({ mode: 'percent', percent: 300, noUpscale: true })).out).toEqual(
			small
		);
		expect(planResize(small, spec({ mode: 'width', width: 150, noUpscale: true })).out).toEqual({
			width: 150,
			height: 100
		});
	});
	it('kotak contain: muat di dalam tanpa memotong', () => {
		const p = planResize(photo, spec({ mode: 'box', width: 1000, height: 1000, fit: 'contain' }));
		expect(p.out).toEqual({ width: 1000, height: 750 });
		expect(p.src).toEqual({ x: 0, y: 0, width: 4000, height: 3000 });
	});
	it('kotak cover: memotong bagian tengah agar mengisi kotak', () => {
		const p = planResize(photo, spec({ mode: 'box', width: 1000, height: 1000, fit: 'cover' }));
		expect(p.out).toEqual({ width: 1000, height: 1000 });
		expect(p.src).toEqual({ x: 500, y: 0, width: 3000, height: 3000 });
		const tall = planResize(
			{ width: 1000, height: 3000 },
			spec({ mode: 'box', width: 500, height: 500, fit: 'cover' })
		);
		expect(tall.src).toEqual({ x: 0, y: 1000, width: 1000, height: 1000 });
	});
	it('kotak stretch: mengisi kotak tanpa memotong', () => {
		const p = planResize(photo, spec({ mode: 'box', width: 500, height: 500, fit: 'stretch' }));
		expect(p.out).toEqual({ width: 500, height: 500 });
		expect(p.src.width).toBe(4000);
	});
	it('kotak yang lebih besar dari gambar diperkecil bersama rasionya saat noUpscale', () => {
		const p = planResize(
			{ width: 400, height: 300 },
			spec({ mode: 'box', width: 800, height: 800, fit: 'stretch', noUpscale: true })
		);
		expect(p.out).toEqual({ width: 300, height: 300 });
	});
	it('menolak nilai kosong, nol, atau negatif dengan pesan yang jelas', () => {
		expect(() => planResize(photo, spec({ mode: 'width', width: 0 }))).toThrow('lebar');
		expect(() => planResize(photo, spec({ mode: 'height', height: -3 }))).toThrow('tinggi');
		expect(() => planResize(photo, spec({ mode: 'percent', percent: Number.NaN }))).toThrow(
			'persen'
		);
		expect(() => planResize(photo, spec({ mode: 'box', width: 10, height: 0 }))).toThrow(
			'lebar dan tinggi'
		);
	});
	it('menolak hasil yang melewati batas kanvas browser', () => {
		expect(() => planResize(photo, spec({ mode: 'width', width: 20000 }))).toThrow('terlalu besar');
		expect(() => planResize(photo, spec({ mode: 'percent', percent: 900 }))).toThrow(
			'terlalu besar'
		);
	});
	it('tidak pernah menghasilkan sisi 0', () => {
		expect(
			planResize({ width: 1000, height: 1 }, spec({ mode: 'width', width: 10 })).out.height
		).toBe(1);
	});
});

describe('potong', () => {
	const bounds = { width: 1000, height: 800 };

	it('clampRect menjaga persegi tetap di dalam gambar', () => {
		expect(clampRect({ x: -50, y: 700, width: 300, height: 300 }, bounds)).toEqual({
			x: 0,
			y: 500,
			width: 300,
			height: 300
		});
		expect(clampRect({ x: 0, y: 0, width: 5000, height: 5000 }, bounds)).toEqual({
			x: 0,
			y: 0,
			width: 1000,
			height: 800
		});
	});
	it('rectForRatio memilih persegi terbesar di tengah', () => {
		expect(rectForRatio(bounds, 1)).toEqual({ x: 100, y: 0, width: 800, height: 800 });
		expect(rectForRatio(bounds, 16 / 9)).toEqual({ x: 0, y: 119, width: 1000, height: 563 });
	});
	it('moveRect tidak keluar dari gambar', () => {
		const r = { x: 100, y: 100, width: 200, height: 200 };
		expect(moveRect(r, 5000, 5000, bounds)).toEqual({ x: 800, y: 600, width: 200, height: 200 });
		expect(moveRect(r, -5000, -5000, bounds)).toEqual({ x: 0, y: 0, width: 200, height: 200 });
	});
	it('resizeRect bebas: menggeser sisi timur dan barat', () => {
		const r = { x: 200, y: 200, width: 300, height: 300 };
		expect(resizeRect(r, 'e', 100, 0, bounds, null)).toMatchObject({ x: 200, width: 400 });
		expect(resizeRect(r, 'w', -100, 0, bounds, null)).toMatchObject({ x: 100, width: 400 });
		expect(resizeRect(r, 'e', -5000, 0, bounds, null).width).toBeGreaterThanOrEqual(8);
	});
	it('resizeRect dengan rasio terkunci: sudut seberang tetap dan rasio terjaga', () => {
		const r = { x: 200, y: 200, width: 300, height: 300 };
		const out = resizeRect(r, 'se', 100, 100, bounds, 1);
		expect(out.x).toBe(200);
		expect(out.y).toBe(200);
		expect(out.width).toBe(out.height);
		expect(out.width).toBe(400);
		const nw = resizeRect(r, 'nw', -100, -100, bounds, 1);
		expect(nw.x + nw.width).toBe(500);
		expect(nw.y + nw.height).toBe(500);
		expect(nw.width).toBe(nw.height);
	});
	it('resizeRect dengan rasio dibatasi tepi gambar', () => {
		const r = { x: 600, y: 500, width: 200, height: 200 };
		const out = resizeRect(r, 'se', 5000, 5000, bounds, 1);
		expect(out.x + out.width).toBeLessThanOrEqual(1000);
		expect(out.y + out.height).toBeLessThanOrEqual(800);
		expect(out.width).toBe(out.height);
	});
});

describe('ukuran cetak', () => {
	it('pas foto pada 300 dpi', () => {
		expect(printPixels([3, 4])).toEqual({ width: 354, height: 472 });
		expect(printPixels([4, 6])).toEqual({ width: 472, height: 709 });
		expect(printPixels([2, 3])).toEqual({ width: 236, height: 354 });
	});
	it('preset pas foto membawa ukuran cm yang cocok dengan rasionya', () => {
		for (const p of RATIO_PRESETS.filter((x) => x.cm)) {
			expect(p.cm![0] / p.cm![1]).toBeCloseTo(p.ratio!, 6);
		}
	});
});

describe('putar dan balik', () => {
	const img = { width: 100, height: 50 };
	const apply = (m: number[], x: number, y: number) => [
		m[0] * x + m[2] * y + m[4],
		m[1] * x + m[3] * y + m[5]
	];

	it('ukuran bertukar pada putaran ganjil', () => {
		expect(orientedSize(img, { ...NO_CHANGE, turns: 1 })).toEqual({ width: 50, height: 100 });
		expect(orientedSize(img, { ...NO_CHANGE, turns: 2 })).toEqual(img);
		expect(orientedSize(img, { ...NO_CHANGE, turns: 3 })).toEqual({ width: 50, height: 100 });
	});
	it('putar 90 searah jarum jam: pojok kiri atas pindah ke kanan atas', () => {
		const m = orientationMatrix(img, { ...NO_CHANGE, turns: 1 });
		expect(apply(m, 0, 0)).toEqual([50, 0]);
		expect(apply(m, 100, 50)).toEqual([0, 100]);
	});
	it('putar 180 dan 270', () => {
		expect(apply(orientationMatrix(img, { ...NO_CHANGE, turns: 2 }), 0, 0)).toEqual([100, 50]);
		expect(apply(orientationMatrix(img, { ...NO_CHANGE, turns: 3 }), 0, 0)).toEqual([0, 100]);
	});
	it('balik horizontal dan vertikal', () => {
		expect(apply(orientationMatrix(img, { ...NO_CHANGE, flipH: true }), 0, 0)).toEqual([100, 0]);
		expect(apply(orientationMatrix(img, { ...NO_CHANGE, flipV: true }), 0, 0)).toEqual([0, 50]);
	});
	it('turn menambah putaran dan berputar penuh setelah empat kali', () => {
		let o = NO_CHANGE;
		for (let i = 0; i < 4; i++) o = turn(o, 1);
		expect(o.turns).toBe(0);
		expect(turn(NO_CHANGE, 3).turns).toBe(3);
	});
});

describe('anchorPoint', () => {
	const area = { width: 1000, height: 600 };
	const box = { width: 200, height: 40 };
	it('sembilan titik jangkar', () => {
		expect(anchorPoint('tl', area, box, 20)).toEqual({ x: 20, y: 20 });
		expect(anchorPoint('br', area, box, 20)).toEqual({ x: 780, y: 540 });
		expect(anchorPoint('mc', area, box, 20)).toEqual({ x: 400, y: 280 });
		expect(anchorPoint('tr', area, box, 0)).toEqual({ x: 800, y: 0 });
		expect(anchorPoint('bl', area, box, 10)).toEqual({ x: 10, y: 550 });
	});
});

describe('searchQuality', () => {
	const sizeAt = (q: number) => Promise.resolve(Math.round(q * 1000));

	it('memilih kualitas tertinggi yang masih muat', async () => {
		const r = await searchQuality(sizeAt, 500);
		expect(r.reached).toBe(true);
		expect(r.bytes).toBeLessThanOrEqual(500);
		expect(r.quality).toBeGreaterThan(0.45);
	});
	it('memakai kualitas maksimum bila sudah muat', async () => {
		const r = await searchQuality(sizeAt, 5000);
		expect(r).toMatchObject({ quality: 0.95, reached: true });
	});
	it('mengaku tidak tercapai bila kualitas terendah pun terlalu besar', async () => {
		const r = await searchQuality(sizeAt, 10);
		expect(r).toMatchObject({ quality: 0.1, reached: false });
	});
});
