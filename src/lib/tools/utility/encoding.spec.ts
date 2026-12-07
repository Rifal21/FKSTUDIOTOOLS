import { describe, expect, it } from 'vitest';
import { fromBase64, toBase64, urlDecode, urlEncode } from './encoding';

describe('base64', () => {
	it('encode ASCII dan Unicode', () => {
		expect(toBase64('hello')).toBe('aGVsbG8=');
		expect(fromBase64(toBase64('Halo dunia 🌏 café'))).toBe('Halo dunia 🌏 café');
	});
	it('varian URL-safe tanpa padding', () => {
		const t = '??>>~~';
		const safe = toBase64(t, true);
		expect(safe).not.toMatch(/[+/=]/);
		expect(fromBase64(safe)).toBe(t);
	});
	it('menerima spasi/baris baru dan padding hilang', () => {
		expect(fromBase64('aGVs\nbG8')).toBe('hello');
	});
	it('menolak input tidak valid', () => {
		expect(() => fromBase64('***')).toThrow(/Base64/);
		expect(() => fromBase64('/w==')).toThrow(/UTF-8/);
	});
	it('teks panjang tidak meluapkan stack', () => {
		const big = 'x'.repeat(200_000);
		expect(fromBase64(toBase64(big))).toBe(big);
	});
});

describe('url', () => {
	it('component vs full', () => {
		expect(urlEncode('a b&c=d/é')).toBe('a%20b%26c%3Dd%2F%C3%A9');
		expect(urlEncode('https://x.id/a b?q=é', 'full')).toBe('https://x.id/a%20b?q=%C3%A9');
	});
	it('decode dan error', () => {
		expect(urlDecode('a%20b')).toBe('a b');
		expect(() => urlDecode('%E0%A4%A')).toThrow();
	});
});
