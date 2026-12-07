import data from './changelog.json';

export type ChangeType = 'baru' | 'diubah' | 'dihapus' | 'diperbaiki';
export type ChangeScope = 'web' | 'desktop' | 'semua';

export interface Change {
	type: ChangeType;
	scope: ChangeScope;
	text: string;
}

export interface Release {
	version: string;
	/** Tanggal ISO (YYYY-MM-DD). */
	date: string;
	title: string;
	summary: string;
	changes: Change[];
}

/** Urutan tampil: yang ditambah dulu, yang dihapus tetap terlihat sebelum perbaikan. */
export const TYPE_ORDER: ChangeType[] = ['baru', 'diubah', 'dihapus', 'diperbaiki'];

export const TYPE_LABEL: Record<ChangeType, string> = {
	baru: 'Baru',
	diubah: 'Diubah',
	dihapus: 'Dihapus',
	diperbaiki: 'Diperbaiki'
};

/** Kalimat penjelas tiap jenis, dipakai sebagai keterangan di halaman perubahan. */
export const TYPE_HINT: Record<ChangeType, string> = {
	baru: 'Fitur yang ditambahkan',
	diubah: 'Fitur yang berubah cara kerja atau tampilannya',
	dihapus: 'Fitur yang dikurangi atau dicabut',
	diperbaiki: 'Masalah yang sudah diatasi'
};

export const SCOPE_LABEL: Record<ChangeScope, string> = {
	web: 'Web',
	desktop: 'Desktop',
	semua: 'Web dan desktop'
};

export const releases = data as Release[];
export const latest = releases[0];

export function groupByType(release: Release) {
	return TYPE_ORDER.map((type) => ({
		type,
		label: TYPE_LABEL[type],
		items: release.changes.filter((c) => c.type === type)
	})).filter((g) => g.items.length);
}

/** Bandingkan nomor versi semver sederhana (mayor.minor.patch). */
export function compareVersions(a: string, b: string): number {
	const pa = a.split('.').map(Number);
	const pb = b.split('.').map(Number);
	for (let i = 0; i < 3; i++) {
		const d = (pa[i] ?? 0) - (pb[i] ?? 0);
		if (d) return d;
	}
	return 0;
}

export function formatDate(iso: string): string {
	return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' }).format(
		new Date(`${iso}T00:00:00Z`)
	);
}

/** Id jangkar yang aman untuk URL, mis. "0.2.0" menjadi "v0-2-0". */
export const versionAnchor = (v: string) => `v${v.replaceAll('.', '-')}`;
