import { describe, expect, it } from 'vitest';
import { formatSrt, formatVtt, parseSubtitle, shiftCues } from './subtitle';

const SRT = `1
00:00:01,000 --> 00:00:03,500
Halo dunia

2
01:02:03,004 --> 01:02:05,000
Baris satu
Baris dua
`;

describe('subtitle', () => {
	it('parse SRT', () => {
		const cues = parseSubtitle(SRT);
		expect(cues).toHaveLength(2);
		expect(cues[0]).toEqual({ start: 1000, end: 3500, text: 'Halo dunia' });
		expect(cues[1].start).toBe(3_723_004);
		expect(cues[1].text).toBe('Baris satu\nBaris dua');
	});
	it('SRT → VTT → SRT bolak-balik', () => {
		const vtt = formatVtt(parseSubtitle(SRT));
		expect(vtt.startsWith('WEBVTT\n\n00:00:01.000 --> 00:00:03.500')).toBe(true);
		expect(formatSrt(parseSubtitle(vtt))).toBe(SRT);
	});
	it('VTT dengan header, NOTE, waktu tanpa jam, dan cue settings', () => {
		const vtt = 'WEBVTT\n\nNOTE komentar\n\nintro\n00:01.500 --> 00:02.000 align:start\nHai\n';
		expect(parseSubtitle(vtt)).toEqual([{ start: 1500, end: 2000, text: 'Hai' }]);
	});
	it('CRLF dan BOM', () => {
		expect(parseSubtitle('\uFEFF1\r\n00:00:01,000 --> 00:00:02,000\r\nA\r\n')[0].text).toBe('A');
	});
	it('geser tidak jadi negatif', () => {
		const [c] = shiftCues([{ start: 500, end: 2000, text: 'x' }], -1000);
		expect(c).toEqual({ start: 0, end: 1000, text: 'x' });
	});
	it('input kosong/sampah melempar error', () => {
		expect(() => parseSubtitle('bukan subtitle')).toThrow();
	});
});
