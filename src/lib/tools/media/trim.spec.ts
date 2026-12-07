import { describe, expect, it } from 'vitest';
import { trimArgs } from './trim';

describe('trimArgs', () => {
	it('kosong = tanpa argumen', () => {
		expect(trimArgs('', '')).toEqual({ pre: [], post: [] });
	});
	it('mulai dan selesai → -ss dan durasi', () => {
		expect(trimArgs('0:10', '0:25')).toEqual({ pre: ['-ss', '10'], post: ['-t', '15'] });
	});
	it('hanya selesai', () => {
		expect(trimArgs('', '30')).toEqual({ pre: [], post: ['-t', '30'] });
	});
	it('hanya mulai', () => {
		expect(trimArgs('5', '')).toEqual({ pre: ['-ss', '5'], post: [] });
	});
	it('menolak input salah', () => {
		expect(() => trimArgs('x', '')).toThrow(/mulai/);
		expect(() => trimArgs('', 'y')).toThrow(/selesai/);
		expect(() => trimArgs('30', '10')).toThrow(/lebih besar/);
	});
});
