import { describe, expect, it } from 'vitest';
import { formatColor, parseColor } from './color';

describe('color', () => {
	it('hex → semua format', () => {
		const c = parseColor('#ff0000')!;
		expect(formatColor(c)).toEqual({
			hex: '#ff0000',
			rgb: 'rgb(255, 0, 0)',
			hsl: 'hsl(0, 100%, 50%)'
		});
	});
	it('hex pendek dan beralpha', () => {
		expect(parseColor('#f0a')).toEqual({ r: 255, g: 0, b: 170, a: 1 });
		expect(parseColor('#00000080')?.a).toBeCloseTo(0.5, 2);
	});
	it('hsl → hex', () => {
		expect(formatColor(parseColor('hsl(120, 100%, 50%)')!).hex).toBe('#00ff00');
		expect(formatColor(parseColor('hsl(210 50% 40%)')!).hex).toBe('#336699');
	});
	it('rgb dengan spasi dan alpha', () => {
		expect(parseColor('rgb(10 20 30 / 50%)')).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
	});
	it('abu-abu tidak menghasilkan NaN', () => {
		expect(formatColor(parseColor('#808080')!).hsl).toBe('hsl(0, 0%, 50%)');
	});
	it('menolak input sampah', () => {
		expect(parseColor('merah')).toBeNull();
		expect(parseColor('#12')).toBeNull();
	});
});
