import { parseTime } from './time';

export interface Trim {
	/** Argumen sebelum -i (seek cepat) */
	pre: string[];
	/** Argumen setelah -i (durasi) */
	post: string[];
}

/** Dari kolom "mulai" dan "selesai" (detik atau mm:ss) menjadi argumen FFmpeg. Kosong = tanpa potong. */
export function trimArgs(start: string, end: string): Trim {
	const s = parseTime(start);
	const e = parseTime(end);
	if (start.trim() && s === null) throw new Error(`Waktu mulai tidak valid: "${start}"`);
	if (end.trim() && e === null) throw new Error(`Waktu selesai tidak valid: "${end}"`);
	if (s !== null && e !== null && e <= s)
		throw new Error('Waktu selesai harus lebih besar dari waktu mulai.');
	const pre = s ? ['-ss', String(s)] : [];
	const post = e !== null ? ['-t', String(e - (s ?? 0))] : [];
	return { pre, post };
}
