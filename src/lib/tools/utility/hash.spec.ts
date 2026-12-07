import { describe, expect, it } from 'vitest';
import { hashBytes } from './hash';

describe('hashBytes', () => {
	it('"abc" cocok dengan vektor standar', async () => {
		const h = await hashBytes(new TextEncoder().encode('abc'));
		expect(h.MD5).toBe('900150983cd24fb0d6963f7d28e17f72');
		expect(h['SHA-1']).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
		expect(h['SHA-256']).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
		expect(h['SHA-512']).toMatch(/^ddaf35a193617aba/);
	});
});
