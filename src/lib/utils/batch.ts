import type { OutFile } from './zip';

export interface BatchError {
	name: string;
	message: string;
}

/**
 * Jalankan pekerjaan satu per satu. Satu file yang gagal tidak menghentikan sisanya:
 * galatnya dicatat per file dan pekerjaan berlanjut.
 */
export async function runBatch(
	files: File[],
	work: (file: File, index: number) => Promise<OutFile>,
	onProgress?: (done: number, total: number) => void
): Promise<{ outs: OutFile[]; errors: BatchError[] }> {
	const outs: OutFile[] = [];
	const errors: BatchError[] = [];
	for (const [i, file] of files.entries()) {
		try {
			outs.push(await work(file, i));
		} catch (e) {
			errors.push({ name: file.name, message: e instanceof Error ? e.message : 'Gagal diproses.' });
		}
		onProgress?.(i + 1, files.length);
	}
	return { outs, errors };
}

/** Ringkasan galat untuk satu paragraf, mis. 'foto.heic: tidak bisa dibaca'. */
export const describeErrors = (errors: BatchError[]) =>
	errors.map((e) => `${e.name}: ${e.message}`).join('\n');
