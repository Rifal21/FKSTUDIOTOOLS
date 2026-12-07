import { describe, expect, it } from 'vitest';
import { parseRecent, pushRecent } from './recent.js';

describe('pushRecent', () => {
	it('yang baru dibuka naik ke atas tanpa duplikat', () => {
		expect(pushRecent(['a', 'b', 'c'], 'c')).toEqual(['c', 'a', 'b']);
		expect(pushRecent([], 'a')).toEqual(['a']);
	});
	it('dibatasi jumlahnya', () => {
		expect(pushRecent(['a', 'b', 'c'], 'd', 3)).toEqual(['d', 'a', 'b']);
	});
});

describe('parseRecent', () => {
	const all = () => true;
	it('data kosong, rusak, atau salah bentuk menjadi daftar kosong', () => {
		expect(parseRecent(null, all)).toEqual([]);
		expect(parseRecent('bukan json', all)).toEqual([]);
		expect(parseRecent('{"a":1}', all)).toEqual([]);
		expect(parseRecent('"teks"', all)).toEqual([]);
	});
	it('menyaring isi yang bukan teks dan slug yang sudah tidak ada', () => {
		expect(parseRecent('["a",3,null,"hilang","b"]', (s) => s !== 'hilang')).toEqual(['a', 'b']);
	});
});
