import { describe, expect, it } from 'vitest';
import { md5 } from './md5';

const enc = (s: string) => new TextEncoder().encode(s);

describe('md5', () => {
	it('vektor uji RFC 1321', () => {
		expect(md5(enc(''))).toBe('d41d8cd98f00b204e9800998ecf8427e');
		expect(md5(enc('abc'))).toBe('900150983cd24fb0d6963f7d28e17f72');
		expect(md5(enc('message digest'))).toBe('f96b697d7cb7938d525a2f31aaf161d0');
		expect(md5(enc('The quick brown fox jumps over the lazy dog'))).toBe(
			'9e107d9d372bb6826bd81d3542a419d6'
		);
	});
	it('panjang di sekitar batas blok 64 byte', () => {
		expect(md5(enc('a'.repeat(55)))).toBe('ef1772b6dff9a122358552954ad0df65');
		expect(md5(enc('a'.repeat(56)))).toBe('3b0c8ac703f828b04c6c197006d17218');
		expect(md5(enc('a'.repeat(64)))).toBe('014842d480b571495a4a0363793f7367');
	});
});
