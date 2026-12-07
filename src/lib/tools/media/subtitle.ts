export interface Cue {
	start: number; // ms
	end: number; // ms
	text: string;
}

const TIME = String.raw`(?:(\d{1,2}):)?(\d{2}):(\d{2})[,.](\d{1,3})`;
const TIMING = new RegExp(String.raw`${TIME}\s*-->\s*${TIME}`);

const toMs = (h: string | undefined, m: string, s: string, ms: string) =>
	(Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s)) * 1000 + Number(ms.padEnd(3, '0'));

export function parseSubtitle(input: string): Cue[] {
	const text = input
		.replace(/^\uFEFF/, '')
		.replace(/\r\n?/g, '\n')
		.trim();
	const cues: Cue[] = [];
	for (const block of text.split(/\n{2,}/)) {
		const lines = block.split('\n');
		const i = lines.findIndex((l) => l.includes('-->'));
		if (i < 0) continue; // header WEBVTT, NOTE, STYLE
		const m = lines[i].match(TIMING);
		if (!m) throw new Error(`Format waktu tidak dikenali: "${lines[i]}"`);
		cues.push({
			start: toMs(m[1], m[2], m[3], m[4]),
			end: toMs(m[5], m[6], m[7], m[8]),
			text: lines.slice(i + 1).join('\n')
		});
	}
	if (!cues.length) throw new Error('Tidak ada subtitle yang bisa dibaca.');
	return cues;
}

function fmt(ms: number, sep: ',' | '.') {
	const t = Math.max(0, Math.round(ms));
	const pad = (n: number, w = 2) => String(n).padStart(w, '0');
	return `${pad(Math.floor(t / 3_600_000))}:${pad(Math.floor(t / 60_000) % 60)}:${pad(Math.floor(t / 1000) % 60)}${sep}${pad(t % 1000, 3)}`;
}

export const formatSrt = (cues: Cue[]) =>
	cues
		.map((c, i) => `${i + 1}\n${fmt(c.start, ',')} --> ${fmt(c.end, ',')}\n${c.text}`)
		.join('\n\n') + '\n';

export const formatVtt = (cues: Cue[]) =>
	'WEBVTT\n\n' +
	cues.map((c) => `${fmt(c.start, '.')} --> ${fmt(c.end, '.')}\n${c.text}`).join('\n\n') +
	'\n';

/** Geser semua waktu; hasil tidak pernah negatif. */
export const shiftCues = (cues: Cue[], ms: number): Cue[] =>
	cues.map((c) => ({ ...c, start: Math.max(0, c.start + ms), end: Math.max(0, c.end + ms) }));
