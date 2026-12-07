import { convertImage, type ConvertOptions } from './convert';

export interface WorkerRequest {
	id: number;
	file: Blob;
	opts: ConvertOptions;
}
export type WorkerResponse =
	{ id: number; ok: true; blob: Blob } | { id: number; ok: false; error: string };

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
	const { id, file, opts } = e.data;
	try {
		const blob = await convertImage(file, opts);
		self.postMessage({ id, ok: true, blob } satisfies WorkerResponse);
	} catch (err) {
		const error = err instanceof Error ? err.message : 'Gagal mengonversi gambar.';
		self.postMessage({ id, ok: false, error } satisfies WorkerResponse);
	}
};
