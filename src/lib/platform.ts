/** Deteksi aplikasi desktop (Tauri) dan jembatan ke perintah native. Hanya dipanggil di browser. */

export function isDesktop(): boolean {
	return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export interface EngineStatus {
	id: string;
	name: string;
	found: boolean;
	path: string | null;
	version: string | null;
	install: string;
}

export interface Converted {
	output: string;
	bytes_in: number;
	bytes_out: number;
}

export async function invokeNative<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
	const { invoke } = await import('@tauri-apps/api/core');
	try {
		return await invoke<T>(cmd, args);
	} catch (e) {
		// Perintah native mengembalikan pesan berbahasa Indonesia sebagai string.
		throw new Error(typeof e === 'string' ? e : 'Perintah gagal dijalankan.', { cause: e });
	}
}

export const listEngines = () => invokeNative<EngineStatus[]>('engines');

/** Dialog pilih file milik sistem; mengembalikan jalur file atau null bila dibatalkan. */
export async function pickFile(extensions: string[], title: string): Promise<string | null> {
	const { open } = await import('@tauri-apps/plugin-dialog');
	const picked = await open({
		multiple: false,
		directory: false,
		title,
		filters: [{ name: 'File yang didukung', extensions }]
	});
	return typeof picked === 'string' ? picked : null;
}

/** Dialog simpan; mengembalikan jalur tujuan atau null bila dibatalkan. */
export async function pickSavePath(defaultName: string, title: string): Promise<string | null> {
	const { save } = await import('@tauri-apps/plugin-dialog');
	return save({ title, defaultPath: defaultName, filters: [{ name: 'PDF', extensions: ['pdf'] }] });
}

export function baseName(path: string): string {
	return path.split(/[\\/]/).pop() ?? path;
}

export function swapExtension(name: string, ext: string, suffix = ''): string {
	const dot = name.lastIndexOf('.');
	return `${dot > 0 ? name.slice(0, dot) : name}${suffix}.${ext}`;
}

/** Kalimat hasil kompresi yang jujur, termasuk saat file tidak mengecil. */
export function describeSavings(before: number, after: number): string {
	if (before <= 0) return '';
	if (after >= before) return 'Ukuran tidak berkurang. File ini sudah cukup padat.';
	const pct = Math.round((1 - after / before) * 100);
	return `Ukuran turun ${pct}%.`;
}
