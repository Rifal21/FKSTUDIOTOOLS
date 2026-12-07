import { describe, expect, it } from 'vitest';
import { convertUnit, formatNumber } from './units';

describe('units', () => {
	it('panjang', () => {
		expect(formatNumber(convertUnit(1, 'length', 'km', 'm'))).toBe('1000');
		expect(formatNumber(convertUnit(1, 'length', 'in', 'cm'))).toBe('2.54');
		expect(formatNumber(convertUnit(1, 'length', 'mi', 'km'))).toBe('1.609344');
	});
	it('suhu', () => {
		expect(convertUnit(100, 'temperature', 'c', 'f')).toBeCloseTo(212);
		expect(convertUnit(32, 'temperature', 'f', 'c')).toBeCloseTo(0);
		expect(convertUnit(0, 'temperature', 'c', 'k')).toBeCloseTo(273.15);
		expect(convertUnit(-40, 'temperature', 'c', 'f')).toBeCloseTo(-40);
	});
	it('ukuran data: desimal vs biner', () => {
		expect(formatNumber(convertUnit(1, 'data', 'gib', 'mib'))).toBe('1024');
		expect(formatNumber(convertUnit(1, 'data', 'gb', 'mb'))).toBe('1000');
	});
	it('kecepatan dan waktu', () => {
		expect(formatNumber(convertUnit(36, 'speed', 'kmh', 'ms'))).toBe('10');
		expect(formatNumber(convertUnit(2, 'time', 'h', 'min'))).toBe('120');
	});
	it('tidak ada noise floating point', () => {
		expect(formatNumber(convertUnit(0.1 + 0.2, 'length', 'm', 'm'))).toBe('0.3');
	});
	it('error pada grup/satuan tak dikenal', () => {
		expect(() => convertUnit(1, 'nope', 'a', 'b')).toThrow();
		expect(() => convertUnit(1, 'length', 'm', 'zz')).toThrow();
	});
});
