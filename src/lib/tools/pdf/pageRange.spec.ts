import { describe, expect, it } from 'vitest';
import { parsePageRanges } from './pageRange';

describe('parsePageRanges', () => {
	it('kosong = semua halaman', () => {
		expect(parsePageRanges('', 3)).toEqual([1, 2, 3]);
		expect(parsePageRanges('  ', 2)).toEqual([1, 2]);
	});
	it('angka, rentang, dan rentang terbuka', () => {
		expect(parsePageRanges('1-3, 5, 8-', 10)).toEqual([1, 2, 3, 5, 8, 9, 10]);
	});
	it('urutan dan duplikat dipertahankan (untuk menyusun ulang)', () => {
		expect(parsePageRanges('3,1,3', 5)).toEqual([3, 1, 3]);
	});
	it('menolak di luar jangkauan, nol, terbalik, dan sampah', () => {
		expect(() => parsePageRanges('6', 5)).toThrow(/jangkauan/);
		expect(() => parsePageRanges('0', 5)).toThrow(/jangkauan/);
		expect(() => parsePageRanges('4-2', 5)).toThrow(/terbalik/);
		expect(() => parsePageRanges('a-b', 5)).toThrow(/tidak valid/);
		expect(() => parsePageRanges(',', 5)).toThrow(/Tidak ada/);
	});
});
