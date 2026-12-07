import { describe, expect, it } from 'vitest';
import { processJson } from './json';

const base = { mode: 'format', indent: 2, sortKeys: false } as const;

describe('processJson', () => {
	it('format dan minify', () => {
		expect(processJson('{"a":1,"b":[1,2]}', base)).toBe(
			'{\n  "a": 1,\n  "b": [\n    1,\n    2\n  ]\n}'
		);
		expect(processJson('{ "a" : 1 }', { ...base, mode: 'minify' })).toBe('{"a":1}');
		expect(processJson('{"a":1}', { ...base, indent: 'tab' })).toBe('{\n\t"a": 1\n}');
	});
	it('mengurutkan kunci secara rekursif, array tetap', () => {
		expect(
			processJson('{"b":{"z":1,"y":2},"a":[{"d":1,"c":2}]}', {
				...base,
				mode: 'minify',
				sortKeys: true
			})
		).toBe('{"a":[{"c":2,"d":1}],"b":{"y":2,"z":1}}');
	});
	it('error menyertakan posisi', () => {
		expect(() => processJson('{\n  "a": 1,\n  oops\n}', base)).toThrow(/baris 3/);
	});
});
