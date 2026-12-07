import { describe, expect, it } from 'vitest';
import {
	AUDIO_OUT,
	IMAGE_OUT,
	OFFICE_EXT,
	VIDEO_OUT,
	isVideoFormat,
	resolveTarget,
	targetsFor
} from './formats.js';

describe('format dokumen', () => {
	it('tujuan mengikuti keluarga dokumen', () => {
		expect(targetsFor('docx')).toContain('odt');
		expect(targetsFor('docx')).not.toContain('xlsx');
		expect(targetsFor('csv')).toContain('xlsx');
		expect(targetsFor('pptx')).toEqual(['pptx', 'odp', 'pdf']);
		expect(targetsFor('exe')).toEqual([]);
	});

	it('setiap format Office punya tujuan, dan PDF selalu ada', () => {
		for (const ext of OFFICE_EXT) expect(targetsFor(ext)).toContain('pdf');
	});

	it('tujuan yang tidak cocok dengan file baru jatuh ke pilihan pertama', () => {
		expect(resolveTarget('docx', 'odt')).toBe('odt');
		expect(resolveTarget('xlsx', 'docx')).toBe('xlsx');
		expect(resolveTarget('exe', 'pdf')).toBe('');
	});
});

describe('format media dan gambar', () => {
	it('video dan audio tidak tumpang tindih', () => {
		const video = VIDEO_OUT.map(([k]) => k);
		for (const [k] of AUDIO_OUT) expect(video).not.toContain(k);
		expect(isVideoFormat('mp4')).toBe(true);
		expect(isVideoFormat('mp3')).toBe(false);
	});

	it('format gambar tujuan tidak berulang', () => {
		const keys = IMAGE_OUT.map(([k]) => k);
		expect(new Set(keys).size).toBe(keys.length);
	});
});
