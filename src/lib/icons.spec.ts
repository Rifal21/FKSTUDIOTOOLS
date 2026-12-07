import { describe, expect, it } from 'vitest';
import { categories, tools } from './tools/registry.js';
import { CATEGORY_ICON, ICONS, TOOL_ICON, iconForTool } from './icons.js';

describe('ikon menu', () => {
	it('setiap tool dan kategori punya ikon yang ada', () => {
		for (const t of tools)
			expect(Object.keys(ICONS), t.slug).toContain(TOOL_ICON[t.slug as keyof typeof TOOL_ICON]);
		for (const c of categories) expect(Object.keys(ICONS), c.id).toContain(CATEGORY_ICON[c.id]);
	});
	it('tidak ada ikon untuk slug yang sudah tidak ada', () => {
		const slugs = new Set(tools.map((t) => t.slug));
		for (const s of Object.keys(TOOL_ICON)) expect(slugs.has(s), s).toBe(true);
	});
	it('ikon punya isi dan hanya perintah path yang sah', () => {
		for (const [name, shape] of Object.entries(ICONS) as [
			string,
			import('./icons.js').IconShape
		][]) {
			const n =
				(shape.soft?.length ?? 0) +
				(shape.d?.length ?? 0) +
				(shape.ring?.length ?? 0) +
				(shape.dots?.length ?? 0);
			expect(n, name).toBeGreaterThan(0);
			for (const p of [...(shape.soft ?? []), ...(shape.d ?? [])]) {
				expect(p, name).toMatch(/^M[-\d., a-zA-Z]+$/);
				expect(p, name).not.toMatch(/NaN|undefined/);
			}
		}
	});
	it('tool tanpa ikon khusus memakai ikon kategorinya', () => {
		expect(iconForTool('belum-ada', 'pdf')).toBe('file');
	});
});
