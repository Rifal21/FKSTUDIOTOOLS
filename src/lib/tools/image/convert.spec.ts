import { describe, expect, it } from 'vitest';
import { fitWidth, outputName } from './convert';

describe('fitWidth', () => {
	it('menjaga ukuran asli saat maxWidth = 0', () => {
		expect(fitWidth(4000, 3000, 0)).toEqual({ width: 4000, height: 3000 });
	});
	it('mengecilkan dengan rasio terjaga', () => {
		expect(fitWidth(4000, 3000, 1000)).toEqual({ width: 1000, height: 750 });
	});
	it('tidak pernah memperbesar gambar', () => {
		expect(fitWidth(800, 600, 2000)).toEqual({ width: 800, height: 600 });
	});
	it('tinggi minimal 1px', () => {
		expect(fitWidth(10000, 1, 100).height).toBe(1);
	});
});

describe('outputName', () => {
	it('mengganti ekstensi', () => {
		expect(outputName('foto liburan.PNG', 'jpeg')).toBe('foto liburan.jpg');
	});
	it('menangani nama tanpa ekstensi', () => {
		expect(outputName('foto', 'webp')).toBe('foto.webp');
	});
	it('hanya mengganti ekstensi terakhir', () => {
		expect(outputName('a.b.c.png', 'webp')).toBe('a.b.c.webp');
	});
});
