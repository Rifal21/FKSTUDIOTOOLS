import { asset } from '$app/paths';
import type { FFmpeg } from '@ffmpeg/ffmpeg';

let instance: Promise<FFmpeg> | null = null;

/** Muat FFmpeg (WASM) sekali; core di-host sendiri di /ffmpeg agar tidak bergantung CDN. */
export function getFFmpeg(): Promise<FFmpeg> {
	instance ??= (async () => {
		const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
			import('@ffmpeg/ffmpeg'),
			import('@ffmpeg/util')
		]);
		const ff = new FFmpeg();
		await ff.load({
			coreURL: await toBlobURL(asset('ffmpeg/ffmpeg-core.js'), 'text/javascript'),
			wasmURL: await toBlobURL(asset('ffmpeg/ffmpeg-core.wasm'), 'application/wasm')
		});
		return ff;
	})().catch((e) => {
		instance = null;
		throw e;
	});
	return instance;
}

/** Hentikan proses yang berjalan. Instance baru dibuat pada pemakaian berikutnya. */
export function resetFFmpeg() {
	const old = instance;
	instance = null;
	old?.then((ff) => ff.terminate()).catch(() => {});
}
