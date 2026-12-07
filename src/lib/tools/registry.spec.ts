import { describe, expect, it } from 'vitest';
import {
	categories,
	desktopToolsForFiles,
	getCategory,
	getTool,
	tools,
	toolsForFiles,
	toolsUsingEngine
} from './registry.js';

describe('registry', () => {
	it('slug unik dan aman untuk URL', () => {
		const slugs = tools.map((t) => t.slug);
		expect(new Set(slugs).size).toBe(slugs.length);
		for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
	});

	it('setiap tool punya kategori yang ada, nama, deskripsi, dan pasangan glyph', () => {
		for (const t of tools) {
			expect(getCategory(t.category), t.slug).toBeDefined();
			expect(t.name.trim(), t.slug).not.toBe('');
			expect(t.description.length, t.slug).toBeGreaterThan(20);
			expect(t.glyph, t.slug).toHaveLength(2);
			expect(t.keywords.length, t.slug).toBeGreaterThan(0);
		}
	});

	it('setiap kategori berisi minimal satu tool dan idnya unik', () => {
		expect(new Set(categories.map((c) => c.id)).size).toBe(categories.length);
		for (const c of categories)
			expect(
				tools.some((t) => t.category === c.id),
				c.id
			).toBe(true);
	});

	it('tool khusus desktop wajib punya alasan, dan tool web tidak', () => {
		for (const t of tools) {
			if (t.desktopOnly) expect(t.desktopReason?.length ?? 0, t.slug).toBeGreaterThan(20);
			else expect(t.desktopReason, t.slug).toBeUndefined();
		}
	});

	it('tool desktop menyebut program yang dipakai, dan hanya program yang dikenal', () => {
		const known = ['libreoffice', 'ghostscript', 'qpdf', 'ffmpeg', 'imagemagick', 'poppler'];
		for (const t of tools) {
			if (t.desktopOnly) {
				expect(t.engines?.length ?? 0, t.slug).toBeGreaterThan(0);
				for (const e of t.engines!) expect(known, `${t.slug}: ${e}`).toContain(e);
			} else {
				expect(t.engines, t.slug).toBeUndefined();
			}
		}
		for (const e of known) expect(toolsUsingEngine(e).length, e).toBeGreaterThan(0);
	});

	it('teks yang tampil tidak memakai tanda pisah yang dilarang gaya tulisan proyek', () => {
		for (const t of tools) {
			for (const text of [t.name, t.description, t.desktopReason ?? '']) {
				expect(text, t.slug).not.toMatch(/[—·]/);
			}
		}
		for (const c of categories) expect(c.name + c.blurb).not.toMatch(/[—·]/);
	});

	it('jumlah tool sesuai: 35 web dan 11 desktop', () => {
		expect(tools.filter((t) => !t.desktopOnly)).toHaveLength(35);
		expect(tools.filter((t) => t.desktopOnly)).toHaveLength(11);
	});

	it('getTool menemukan tool baru', () => {
		for (const slug of [
			'image-resize',
			'image-compress',
			'image-crop',
			'image-rotate',
			'image-watermark',
			'image-exif',
			'image-remove-bg',
			'pdf-page-numbers',
			'pdf-watermark',
			'pdf-sign',
			'image-resize-batch',
			'pdf-extract-images',
			'pdf-repair'
		]) {
			expect(getTool(slug), slug).toBeDefined();
		}
	});

	it('PDF yang dijatuhkan menawarkan tool PDF web baru, dan tool desktop ditawarkan terpisah', () => {
		const pdf = [{ name: 'a.pdf', type: 'application/pdf' }];
		const web = toolsForFiles(pdf).map((t) => t.slug);
		expect(web).toEqual(expect.arrayContaining(['pdf-page-numbers', 'pdf-watermark', 'pdf-sign']));
		const desk = desktopToolsForFiles(pdf).map((t) => t.slug);
		expect(desk).toEqual(expect.arrayContaining(['pdf-repair', 'pdf-extract-images']));
		expect(web).not.toContain('pdf-repair');
	});

	it('gambar yang dijatuhkan menawarkan tool gambar baru', () => {
		const web = toolsForFiles([{ name: 'a.jpg', type: 'image/jpeg' }]).map((t) => t.slug);
		expect(web).toEqual(
			expect.arrayContaining([
				'image-resize',
				'image-compress',
				'image-crop',
				'image-rotate',
				'image-watermark',
				'image-exif',
				'image-remove-bg'
			])
		);
	});
});
