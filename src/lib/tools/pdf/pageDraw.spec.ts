import { describe, expect, it } from 'vitest';
import {
	centeredTextOrigin,
	footerPoint,
	pageNumberLabel,
	toNative,
	visualSize,
	type PageGeometry
} from './pageDraw.js';

const g = (
	rotation: PageGeometry['rotation'],
	extra: Partial<PageGeometry> = {}
): PageGeometry => ({
	x: 0,
	y: 0,
	width: 600,
	height: 800,
	rotation,
	...extra
});

describe('visualSize', () => {
	it('ukuran bertukar pada putaran 90 dan 270', () => {
		expect(visualSize(g(0))).toEqual({ width: 600, height: 800 });
		expect(visualSize(g(90))).toEqual({ width: 800, height: 600 });
		expect(visualSize(g(180))).toEqual({ width: 600, height: 800 });
		expect(visualSize(g(270))).toEqual({ width: 800, height: 600 });
	});
});

describe('toNative', () => {
	it('tanpa putaran: tidak berubah selain asal kotak', () => {
		expect(toNative(g(0), 10, 20)).toEqual({ x: 10, y: 20, angle: 0 });
		expect(toNative(g(0, { x: 5, y: 7 }), 10, 20)).toEqual({ x: 15, y: 27, angle: 0 });
	});
	it('putar 90: pojok kiri bawah tampilan ada di pojok kiri atas halaman asli', () => {
		// Tampilan 800 x 600; pojok kiri bawah tampilan (0,0).
		expect(toNative(g(90), 0, 0)).toEqual({ x: 600, y: 0, angle: 90 });
		// Pojok kanan atas tampilan (800, 600) = pojok asli (0, 800).
		expect(toNative(g(90), 800, 600)).toEqual({ x: 0, y: 800, angle: 90 });
	});
	it('putar 180: titik dicerminkan', () => {
		expect(toNative(g(180), 0, 0)).toEqual({ x: 600, y: 800, angle: 180 });
		expect(toNative(g(180), 600, 800)).toEqual({ x: 0, y: 0, angle: 180 });
	});
	it('putar 270', () => {
		expect(toNative(g(270), 0, 0)).toEqual({ x: 0, y: 800, angle: 270 });
		expect(toNative(g(270), 800, 600)).toEqual({ x: 600, y: 0, angle: 270 });
	});
	it('semua pojok tampilan jatuh di dalam halaman asli', () => {
		for (const r of [0, 90, 180, 270] as const) {
			const geo = g(r);
			const v = visualSize(geo);
			for (const [vx, vy] of [
				[0, 0],
				[v.width, 0],
				[0, v.height],
				[v.width, v.height]
			]) {
				const n = toNative(geo, vx, vy);
				expect(n.x).toBeGreaterThanOrEqual(0);
				expect(n.x).toBeLessThanOrEqual(600);
				expect(n.y).toBeGreaterThanOrEqual(0);
				expect(n.y).toBeLessThanOrEqual(800);
			}
		}
	});
	it('garis dasar teks searah dengan sumbu x tampilan', () => {
		// Pada putaran 90, bergerak ke kanan di tampilan berarti naik (y bertambah) di halaman asli.
		const a = toNative(g(90), 0, 0);
		const b = toNative(g(90), 100, 0);
		expect(b.x - a.x).toBe(0);
		expect(b.y - a.y).toBe(100);
	});
});

describe('centeredTextOrigin', () => {
	it('tanpa sudut: awal teks di kiri-bawah kotak teks yang berpusat', () => {
		expect(centeredTextOrigin(300, 400, 200, 40, 0)).toEqual({ x: 200, y: 380 });
	});
	it('diputar 90: teks berpusat tetap berpusat di titik yang sama', () => {
		const o = centeredTextOrigin(300, 400, 200, 40, 90);
		// Pusat teks = awal + R(90)*(100, 20) harus kembali ke (300, 400).
		const cx = o.x + (100 * Math.cos(Math.PI / 2) - 20 * Math.sin(Math.PI / 2));
		const cy = o.y + (100 * Math.sin(Math.PI / 2) + 20 * Math.cos(Math.PI / 2));
		expect(cx).toBeCloseTo(300);
		expect(cy).toBeCloseTo(400);
	});
});

describe('nomor halaman', () => {
	it('empat format label', () => {
		expect(pageNumberLabel('plain', 3, 10)).toBe('3');
		expect(pageNumberLabel('page', 3, 10)).toBe('Halaman 3');
		expect(pageNumberLabel('of', 3, 10)).toBe('3 / 10');
		expect(pageNumberLabel('page-of', 3, 10)).toBe('Halaman 3 dari 10');
	});
	it('posisi kaki dan kepala halaman', () => {
		const view = { width: 600, height: 800 };
		expect(footerPoint('bc', view, 100, 12, 30)).toEqual({ x: 250, y: 30 });
		expect(footerPoint('br', view, 100, 12, 30)).toEqual({ x: 470, y: 30 });
		expect(footerPoint('bl', view, 100, 12, 30)).toEqual({ x: 30, y: 30 });
		expect(footerPoint('tc', view, 100, 12, 30)).toEqual({ x: 250, y: 758 });
	});
});
