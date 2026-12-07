// Menyalin core FFmpeg (WASM, ~32 MB) dari node_modules ke static/ffmpeg agar di-host sendiri.
import { cpSync, mkdirSync, existsSync } from 'node:fs';

const src = 'node_modules/@ffmpeg/core/dist/esm';
const dest = 'static/ffmpeg';
if (!existsSync(src)) {
	console.warn('[copy-ffmpeg] @ffmpeg/core belum terpasang, dilewati.');
	process.exit(0);
}
mkdirSync(dest, { recursive: true });
for (const f of ['ffmpeg-core.js', 'ffmpeg-core.wasm']) cpSync(`${src}/${f}`, `${dest}/${f}`);
