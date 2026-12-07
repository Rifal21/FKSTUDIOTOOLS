import { describe, expect, it } from 'vitest';
import { parseTime } from './time';

describe('parseTime', () => {
	it('berbagai bentuk', () => {
		expect(parseTime('45')).toBe(45);
		expect(parseTime('1:30')).toBe(90);
		expect(parseTime('01:02:03.5')).toBe(3723.5);
	});
	it('kosong atau salah → null', () => {
		expect(parseTime('')).toBeNull();
		expect(parseTime('  ')).toBeNull();
		expect(parseTime('abc')).toBeNull();
		expect(parseTime('1:2:3:4')).toBeNull();
		expect(parseTime('-5')).toBeNull();
	});
});
