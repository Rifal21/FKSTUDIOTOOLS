import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { renderChangelog, renderReleaseNotes } from '../../scripts/changelog-md.mjs';
import { TYPE_ORDER, compareVersions, groupByType, releases, versionAnchor } from './changelog.js';

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
	version: string;
};
const cargo = readFileSync(new URL('../../src-tauri/Cargo.toml', import.meta.url), 'utf8');
const tauri = JSON.parse(
	readFileSync(new URL('../../src-tauri/tauri.conf.json', import.meta.url), 'utf8')
) as { version: string };

describe('changelog', () => {
	it('versi berformat semver, unik, dan terurut dari yang terbaru', () => {
		for (const r of releases) expect(r.version, r.version).toMatch(/^\d+\.\d+\.\d+$/);
		expect(new Set(releases.map((r) => r.version)).size).toBe(releases.length);
		for (let i = 1; i < releases.length; i++) {
			expect(compareVersions(releases[i - 1].version, releases[i].version)).toBeGreaterThan(0);
		}
	});

	it('rilis terbaru sama dengan versi di package.json, Cargo.toml, dan tauri.conf.json', () => {
		expect(releases[0].version).toBe(pkg.version);
		expect(cargo).toMatch(new RegExp(`^version = "${pkg.version}"`, 'm'));
		expect(tauri.version).toBe(pkg.version);
	});

	it('tiap rilis punya tanggal ISO, judul, ringkasan, dan minimal satu perubahan', () => {
		for (const r of releases) {
			expect(r.date, r.version).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(Number.isNaN(Date.parse(r.date)), r.version).toBe(false);
			expect(r.title.length, r.version).toBeGreaterThan(0);
			expect(r.summary.length, r.version).toBeGreaterThan(0);
			expect(r.changes.length, r.version).toBeGreaterThan(0);
		}
	});

	it('jenis dan lingkup perubahan dikenal, teks tanpa em dash atau titik tengah', () => {
		for (const r of releases) {
			for (const c of r.changes) {
				expect(TYPE_ORDER).toContain(c.type);
				expect(['web', 'desktop', 'semua']).toContain(c.scope);
				expect(c.text).not.toMatch(/[—·]/);
				expect(c.text.trim()).toBe(c.text);
			}
			expect(r.title + r.summary).not.toMatch(/[—·]/);
		}
	});

	it('groupByType mengikuti urutan dan membuang jenis yang kosong', () => {
		const groups = groupByType(releases[0]);
		const types = groups.map((g) => g.type);
		expect(types).toEqual(TYPE_ORDER.filter((t) => types.includes(t)));
		expect(groups.every((g) => g.items.length > 0)).toBe(true);
		expect(groups.reduce((n, g) => n + g.items.length, 0)).toBe(releases[0].changes.length);
	});

	it('jangkar versi aman untuk URL dan unik', () => {
		expect(versionAnchor('0.2.0')).toBe('v0-2-0');
		expect(new Set(releases.map((r) => versionAnchor(r.version))).size).toBe(releases.length);
	});

	it('CHANGELOG.md sama persis dengan hasil render dari changelog.json', () => {
		const file = readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8');
		expect(file, 'jalankan npm run changelog').toBe(renderChangelog(releases));
	});

	it('catatan rilis GitHub memuat ringkasan dan semua perubahan versi itu', () => {
		const notes = renderReleaseNotes(releases[0]);
		expect(notes).toContain(releases[0].summary);
		for (const c of releases[0].changes) expect(notes).toContain(c.text);
		expect(notes).not.toContain(releases[1].title);
	});

	it('skrip catatan rilis menerima v0.x.y dan menolak versi yang tidak ada', () => {
		const run = (v: string) =>
			execFileSync('node', ['scripts/changelog-md.mjs', '--notes', v], { encoding: 'utf8' });
		expect(run(`v${releases[0].version}`)).toBe(renderReleaseNotes(releases[0]));
		expect(() =>
			execFileSync('node', ['scripts/changelog-md.mjs', '--notes', '9.9.9'], { stdio: 'pipe' })
		).toThrow();
	});
});
