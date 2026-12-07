import { describe, expect, it } from 'vitest';
import { uniqueNames } from './zip';

describe('uniqueNames', () => {
	it('membiarkan nama yang sudah unik', () => {
		expect(uniqueNames(['a.png', 'b.png'])).toEqual(['a.png', 'b.png']);
	});
	it('menambah penomoran untuk nama kembar', () => {
		expect(uniqueNames(['a.png', 'a.png', 'a.png'])).toEqual(['a.png', 'a (2).png', 'a (3).png']);
	});
	it('menangani nama tanpa ekstensi', () => {
		expect(uniqueNames(['x', 'x'])).toEqual(['x', 'x (2)']);
	});
});
