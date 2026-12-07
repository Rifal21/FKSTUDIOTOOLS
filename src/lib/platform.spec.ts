import { describe, expect, it } from 'vitest';
import { baseName, describeSavings, swapExtension } from './platform.js';

describe('platform helpers', () => {
	it('mengambil nama file dari jalur Linux dan Windows', () => {
		expect(baseName('/home/a/laporan.docx')).toBe('laporan.docx');
		expect(baseName('C:\\Users\\a\\laporan.docx')).toBe('laporan.docx');
	});

	it('mengganti ekstensi dan menambah akhiran', () => {
		expect(swapExtension('laporan.docx', 'pdf')).toBe('laporan.pdf');
		expect(swapExtension('laporan.final.pdf', 'pdf', '-kecil')).toBe('laporan.final-kecil.pdf');
		expect(swapExtension('tanpa-ekstensi', 'pdf')).toBe('tanpa-ekstensi.pdf');
		expect(swapExtension('.bashrc', 'pdf')).toBe('.bashrc.pdf');
	});

	it('menjelaskan hasil kompresi tanpa melebih-lebihkan', () => {
		expect(describeSavings(1000, 250)).toBe('Ukuran turun 75%.');
		expect(describeSavings(1000, 1000)).toContain('tidak berkurang');
		expect(describeSavings(1000, 1200)).toContain('tidak berkurang');
		expect(describeSavings(0, 0)).toBe('');
	});
});
