import { describe, expect, it } from 'vitest';
import { buildXlsx, detectFormat, parseText, parseXlsx, stringifyText, toRows } from './dataconv';

describe('csv', () => {
	it('csv → json dengan tipe angka/boolean', () => {
		const data = parseText('nama,umur,aktif\nAni,30,true\nBudi,25,false', 'csv');
		expect(data).toEqual([
			{ nama: 'Ani', umur: 30, aktif: true },
			{ nama: 'Budi', umur: 25, aktif: false }
		]);
	});
	it('mendeteksi pemisah titik-koma', () => {
		expect(parseText('a;b\n1;2', 'csv')).toEqual([{ a: 1, b: 2 }]);
	});
	it('BOM dan baris kosong diabaikan', () => {
		expect(parseText('\uFEFFa,b\n1,2\n\n', 'csv')).toEqual([{ a: 1, b: 2 }]);
	});
	it('json → csv: kolom gabungan dan nilai bersarang', () => {
		const out = stringifyText(
			[
				{ a: 1, b: { x: 1 } },
				{ a: 2, c: 'hai, dunia' }
			],
			'csv'
		);
		expect(out).toBe('a,b,c\n1,"{""x"":1}",\n2,,"hai, dunia"');
	});
	it('tsv', () => {
		expect(stringifyText([{ a: 1, b: 2 }], 'tsv')).toBe('a\tb\n1\t2');
		expect(parseText('a\tb\n1\t2', 'tsv')).toEqual([{ a: 1, b: 2 }]);
	});
});

describe('json & yaml', () => {
	it('bolak-balik', () => {
		const obj = [{ nama: 'Ani', tags: ['a', 'b'] }];
		expect(parseText(stringifyText(obj, 'yaml'), 'yaml')).toEqual(obj);
		expect(parseText(stringifyText(obj, 'json'), 'json')).toEqual(obj);
	});
	it('JSON rusak melempar error', () => {
		expect(() => parseText('{bad', 'json')).toThrow();
	});
});

describe('toRows', () => {
	it('bentuk non-tabel', () => {
		expect(toRows({ a: 1 })).toEqual([{ a: 1 }]);
		expect(toRows([1, 2])).toEqual([{ value: 1 }, { value: 2 }]);
		expect(toRows([[1, 2]])).toEqual([{ kolom1: 1, kolom2: 2 }]);
	});
});

describe('xlsx', () => {
	it('bolak-balik', async () => {
		const rows = [
			{ nama: 'Ani', umur: 30 },
			{ nama: 'Budi', umur: 25 }
		];
		const bytes = await buildXlsx(rows);
		const buf = bytes.buffer.slice(
			bytes.byteOffset,
			bytes.byteOffset + bytes.byteLength
		) as ArrayBuffer;
		expect(await parseXlsx(buf)).toEqual(rows);
	});
});

describe('detectFormat', () => {
	it('dari ekstensi', () => {
		expect(detectFormat('Data.CSV')).toBe('csv');
		expect(detectFormat('x.yml')).toBe('yaml');
		expect(detectFormat('x.xls')).toBe('xlsx');
		expect(detectFormat('x.png')).toBeNull();
	});
});
