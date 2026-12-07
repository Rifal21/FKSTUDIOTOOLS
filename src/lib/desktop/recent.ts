/** Riwayat tool yang terakhir dibuka, hanya disimpan di komputer ini (aplikasi desktop). */

export const RECENT_KEY = 'fk-recent';

/** Tool yang baru dibuka naik ke paling atas, tanpa duplikat, dibatasi sebanyak `max`. */
export function pushRecent(list: string[], slug: string, max = 6): string[] {
	return [slug, ...list.filter((s) => s !== slug)].slice(0, max);
}

/** Baca riwayat dengan aman: data rusak atau bentuk salah menjadi daftar kosong. */
export function parseRecent(raw: string | null, valid: (slug: string) => boolean): string[] {
	if (!raw) return [];
	try {
		const data: unknown = JSON.parse(raw);
		if (!Array.isArray(data)) return [];
		return data.filter((s): s is string => typeof s === 'string' && valid(s));
	} catch {
		return [];
	}
}

export function loadRecent(valid: (slug: string) => boolean): string[] {
	try {
		return parseRecent(localStorage.getItem(RECENT_KEY), valid);
	} catch {
		return [];
	}
}

export function rememberTool(slug: string, valid: (slug: string) => boolean): string[] {
	const next = pushRecent(loadRecent(valid), slug);
	try {
		localStorage.setItem(RECENT_KEY, JSON.stringify(next));
	} catch {
		/* penyimpanan diblokir: riwayat tidak tersimpan, aplikasi tetap jalan */
	}
	return next;
}
