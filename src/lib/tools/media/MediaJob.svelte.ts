import { getFFmpeg, resetFFmpeg } from '#lib/engines/ffmpeg.js';
import { errorMessage } from '#lib/utils/file.js';
import type { OutFile } from '#lib/utils/zip.js';

export interface Plan {
	ext: string;
	mime: string;
	args: (input: string, output: string) => string[];
}

export class MediaJob {
	files = $state<File[]>([]);
	status = $state<'idle' | 'loading' | 'working' | 'done' | 'error'>('idle');
	progress = $state(0);
	label = $state('');
	error = $state('');
	results = $state.raw<OutFile[]>([]);
	#cancelled = false;

	get busy() {
		return this.status === 'loading' || this.status === 'working';
	}

	add(files: File[], accept: (f: File) => boolean) {
		this.files.push(...files.filter(accept));
		this.status = 'idle';
	}

	remove(i: number) {
		this.files.splice(i, 1);
	}

	cancel() {
		this.#cancelled = true;
		resetFFmpeg();
	}

	/** `plan` boleh melempar Error (mis. input waktu salah); pesannya ditampilkan ke pengguna. */
	async run(plan: (file: File) => Plan, nameFor: (file: File, ext: string) => string) {
		this.#cancelled = false;
		this.error = '';
		this.results = [];
		this.progress = 0;
		this.status = 'loading';
		this.label = 'Memuat mesin konversi (±32 MB, hanya sekali)…';
		try {
			const plans = this.files.map((f) => plan(f));
			const ff = await getFFmpeg();
			const logs: string[] = [];
			const onLog = ({ message }: { message: string }) => {
				logs.push(message);
				if (logs.length > 30) logs.shift();
			};
			const onProgress = ({ progress }: { progress: number }) => {
				this.progress = Math.min(1, Math.max(0, progress));
			};
			ff.on('log', onLog);
			ff.on('progress', onProgress);
			const out: OutFile[] = [];
			try {
				for (const [i, file] of this.files.entries()) {
					const p = plans[i];
					this.status = 'working';
					this.progress = 0;
					this.label = `(${i + 1}/${this.files.length}) ${file.name}`;
					const ext =
						(file.name.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
					const inName = `input-${i}.${ext}`;
					const outName = `output-${i}.${p.ext}`;
					logs.length = 0;
					await ff.writeFile(inName, new Uint8Array(await file.arrayBuffer()));
					try {
						const code = await ff.exec(p.args(inName, outName));
						if (code !== 0) {
							const tail = logs
								.filter((l) => l.trim())
								.slice(-4)
								.join('\n');
							throw new Error(`FFmpeg gagal memproses "${file.name}".\n${tail}`);
						}
						const data = await ff.readFile(outName);
						if (typeof data === 'string') throw new Error('Keluaran FFmpeg tidak valid.');
						out.push({
							name: nameFor(file, p.ext),
							blob: new Blob([data.slice()], { type: p.mime })
						});
					} finally {
						await ff.deleteFile(inName).catch(() => {});
						await ff.deleteFile(outName).catch(() => {});
					}
				}
			} finally {
				ff.off('log', onLog);
				ff.off('progress', onProgress);
			}
			this.results = out;
			this.progress = 1;
			this.status = 'done';
		} catch (e) {
			if (this.#cancelled) {
				this.status = 'idle';
				this.label = '';
				return;
			}
			this.error = errorMessage(e, 'Konversi gagal.');
			this.status = 'error';
		}
	}
}
