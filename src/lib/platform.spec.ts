import { describe, expect, it } from 'vitest';
import {
	baseName,
	describeResult,
	describeSavings,
	dirName,
	extOf,
	joinPath,
	shortVersion,
	swapExtension
} from './platform.js';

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

	it('memecah dan menyusun jalur di kedua sistem', () => {
		expect(dirName('/home/a/laporan.docx')).toBe('/home/a');
		expect(dirName('C:\\Users\\a\\laporan.docx')).toBe('C:\\Users\\a');
		expect(dirName('laporan.docx')).toBe('');
		expect(joinPath('/home/a', 'x.pdf')).toBe('/home/a/x.pdf');
		expect(joinPath('C:\\Users\\a', 'x.pdf')).toBe('C:\\Users\\a\\x.pdf');
		expect(joinPath('', 'x.pdf')).toBe('x.pdf');
	});

	it('membaca ekstensi huruf kecil dan mengabaikan file tanpa ekstensi', () => {
		expect(extOf('/a/Foto.HEIC')).toBe('heic');
		expect(extOf('/a/.bashrc')).toBe('');
		expect(extOf('/a/README')).toBe('');
	});

	it('merangkum hasil batch apa adanya', () => {
		const out = { path: '/a', bytes_in: 1, bytes_out: 1 };
		const err = { input: '/b', message: 'rusak' };
		expect(describeResult({ outputs: [out, out], errors: [] }, 'gambar')).toBe(
			'2 gambar tersimpan.'
		);
		expect(describeResult({ outputs: [out], errors: [err] }, 'gambar')).toBe(
			'1 gambar berhasil, 1 gagal.'
		);
		expect(describeResult({ outputs: [], errors: [err] }, 'gambar')).toBe(
			'Tidak ada gambar yang berhasil diproses.'
		);
	});
});

describe('shortVersion', () => {
	it('memangkas baris versi panjang menjadi nama dan nomor', () => {
		expect(
			shortVersion(
				'Version: ImageMagick 7.1.2-36 Q16-HDRI x86_64 983df25e4:20261116 https://imagemagick.org'
			)
		).toBe('ImageMagick 7.1.2-36');
		expect(shortVersion('ffmpeg version n9.1 Copyright (c) 2000-2026 the FFmpeg developers')).toBe(
			'ffmpeg version n9.1'
		);
		expect(shortVersion('LibreOffice 26.2.7.3 620(Build:3)')).toBe('LibreOffice 26.2.7.3');
		expect(shortVersion('qpdf version 12.4.2')).toBe('qpdf version 12.4.2');
		expect(shortVersion('10.08.0')).toBe('10.08.0');
	});
	it('kosong tetap kosong', () => {
		expect(shortVersion(null)).toBe('');
		expect(shortVersion('')).toBe('');
	});
});
