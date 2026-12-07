// Menyalin berkas WASM yang di-host sendiri dari node_modules ke static/ agar tidak bergantung CDN:
// core FFmpeg (~32 MB) ke static/ffmpeg dan mesin ONNX (~15 MB) ke static/ort.
import { cpSync, mkdirSync, existsSync } from 'node:fs';

const jobs = [
	{
		name: 'ffmpeg',
		src: 'node_modules/@ffmpeg/core/dist/esm',
		dest: 'static/ffmpeg',
		files: ['ffmpeg-core.js', 'ffmpeg-core.wasm']
	},
	{
		name: 'ort',
		src: 'node_modules/onnxruntime-web/dist',
		dest: 'static/ort',
		files: ['ort-wasm-simd-threaded.wasm']
	}
];

for (const { name, src, dest, files } of jobs) {
	if (!existsSync(src)) {
		console.warn(`[copy-assets] ${name} belum terpasang, dilewati.`);
		continue;
	}
	mkdirSync(dest, { recursive: true });
	for (const f of files) cpSync(`${src}/${f}`, `${dest}/${f}`);
}
