import { describe, expect, it } from 'vitest';
import { fontPx, isDark, tileGrid } from './watermark.js';

describe('watermark', () => {
	it('tinggi huruf mengikuti lebar gambar dan tidak di bawah 8 piksel', () => {
		expect(fontPx({ width: 2000, height: 1000 }, 5)).toBe(100);
		expect(fontPx({ width: 100, height: 100 }, 1)).toBe(8);
	});
	it('ubin menutupi seluruh area, termasuk pojok setelah diputar', () => {
		const area = { width: 800, height: 600 };
		const pts = tileGrid(area, { x: 200, y: 100 });
		const diag = Math.hypot(area.width, area.height);
		expect(Math.min(...pts.map((p) => p.x))).toBeLessThan(-diag / 2);
		expect(Math.max(...pts.map((p) => p.x))).toBeGreaterThan(diag / 2 - 200);
		expect(Math.min(...pts.map((p) => p.y))).toBeLessThan(-diag / 2);
		expect(Math.max(...pts.map((p) => p.y))).toBeGreaterThan(diag / 2 - 100);
	});
	it('baris ubin bergantian digeser setengah langkah', () => {
		const pts = tileGrid({ width: 100, height: 100 }, { x: 40, y: 40 });
		const ys = [...new Set(pts.map((p) => p.y))];
		const firstX = (y: number) => Math.min(...pts.filter((p) => p.y === y).map((p) => p.x));
		expect(firstX(ys[1]) - firstX(ys[0])).toBeCloseTo(20);
	});
	it('isDark memilih warna garis tepi yang kontras', () => {
		expect(isDark('#000000')).toBe(true);
		expect(isDark('#ffffff')).toBe(false);
		expect(isDark('#ffc61a')).toBe(false);
		expect(isDark('#1b5cf2')).toBe(true);
		expect(isDark('bukan-warna')).toBe(false);
	});
});
