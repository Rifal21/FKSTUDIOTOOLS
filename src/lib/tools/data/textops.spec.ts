import { describe, expect, it } from 'vitest';
import { convertCase, lineOp, splitWords, textStats } from './textops';

describe('textStats', () => {
	it('menghitung dasar', () => {
		const s = textStats('Halo dunia. Apa kabar?\n\nBaik sekali!');
		expect(s.words).toBe(6);
		expect(s.sentences).toBe(3);
		expect(s.paragraphs).toBe(2);
		expect(s.lines).toBe(3);
	});
	it('teks kosong', () => {
		expect(textStats('')).toMatchObject({ chars: 0, words: 0, lines: 0, readingMinutes: 0 });
	});
	it('emoji dihitung sebagai satu karakter', () => {
		expect(textStats('a🌏b').chars).toBe(3);
	});
});

describe('convertCase', () => {
	it('memecah kata dari berbagai gaya', () => {
		expect(splitWords('helloWorld_foo-bar baz')).toEqual(['hello', 'World', 'foo', 'bar', 'baz']);
	});
	it('gaya identifier', () => {
		const t = 'hello big world';
		expect(convertCase(t, 'camel')).toBe('helloBigWorld');
		expect(convertCase(t, 'pascal')).toBe('HelloBigWorld');
		expect(convertCase(t, 'snake')).toBe('hello_big_world');
		expect(convertCase(t, 'kebab')).toBe('hello-big-world');
		expect(convertCase(t, 'constant')).toBe('HELLO_BIG_WORLD');
		expect(convertCase('fooBarBaz', 'snake')).toBe('foo_bar_baz');
	});
	it('title dan sentence', () => {
		expect(convertCase('SELAMAT pagi dunia', 'title')).toBe('Selamat Pagi Dunia');
		expect(convertCase('HALO. APA kabar? baik', 'sentence')).toBe('Halo. Apa kabar? Baik');
	});
});

describe('lineOp', () => {
	it('urut natural', () => {
		expect(lineOp('item10\nitem2\nitem1', 'sort-asc')).toBe('item1\nitem2\nitem10');
		expect(lineOp('a\nc\nb', 'sort-desc')).toBe('c\nb\na');
	});
	it('hapus duplikat mempertahankan urutan pertama', () => {
		expect(lineOp('b\na\nb\nc\na', 'unique')).toBe('b\na\nc');
	});
	it('hapus baris kosong, trim, balik', () => {
		expect(lineOp('a\n\n  \nb', 'no-empty')).toBe('a\nb');
		expect(lineOp('  a  \n b', 'trim')).toBe('a\nb');
		expect(lineOp('1\n2\n3', 'reverse')).toBe('3\n2\n1');
	});
});
