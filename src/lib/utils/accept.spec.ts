import { describe, expect, it } from 'vitest';
import { matchesAccept } from './accept';

const f = (name: string, type = '') => ({ name, type });

describe('matchesAccept', () => {
	it('ekstensi, tanpa peduli huruf besar/kecil', () => {
		expect(matchesAccept(f('Laporan.PDF'), '.pdf')).toBe(true);
		expect(matchesAccept(f('laporan.pdf.exe'), '.pdf')).toBe(false);
	});
	it('wildcard MIME', () => {
		expect(matchesAccept(f('a.heic', 'image/heic'), 'image/*')).toBe(true);
		expect(matchesAccept(f('a.mp4', 'video/mp4'), 'image/*')).toBe(false);
	});
	it('MIME persis dan daftar campuran', () => {
		expect(matchesAccept(f('x', 'application/pdf'), 'application/pdf,.pdf')).toBe(true);
		expect(matchesAccept(f('x.md'), '.md,.markdown')).toBe(true);
	});
	it('tipe MIME kosong (umum untuk .md/.srt) tetap cocok lewat ekstensi', () => {
		expect(matchesAccept(f('film.srt', ''), '.srt,.vtt')).toBe(true);
	});
	it('apa saja dan accept kosong', () => {
		expect(matchesAccept(f('x.zzz'), '*/*')).toBe(true);
		expect(matchesAccept(f('x.zzz'), '')).toBe(true);
	});
});
