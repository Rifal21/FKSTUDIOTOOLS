<script lang="ts">
	import MediaPanel from '#lib/components/MediaPanel.svelte';
	import TrimFields from '#lib/components/TrimFields.svelte';
	import { baseName } from '#lib/utils/file.js';
	import { MediaJob, type Plan } from './MediaJob.svelte.js';
	import { trimArgs } from './trim.js';

	type Fmt = 'mp4' | 'webm' | 'mkv';
	const FORMATS: Record<Fmt, { name: string; mime: string }> = {
		mp4: { name: 'MP4 (H.264)', mime: 'video/mp4' },
		mkv: { name: 'MKV (H.264)', mime: 'video/x-matroska' },
		webm: { name: 'WebM (VP8)', mime: 'video/webm' }
	};
	const QUALITY = {
		high: 'Tinggi',
		medium: 'Sedang (hemat ukuran)',
		low: 'Rendah (file kecil)'
	} as const;
	const CRF = {
		h264: { high: 20, medium: 26, low: 32 },
		vp8: { high: 10, medium: 18, low: 28 }
	};

	const job = new MediaJob();
	let format = $state<Fmt>('mp4');
	let quality = $state<keyof typeof QUALITY>('medium');
	let height = $state(0);
	let mute = $state(false);
	let start = $state('');
	let end = $state('');

	function run() {
		const f = format;
		const q = quality;
		const h = height;
		const noAudio = mute;
		void job.run(
			(): Plan => {
				const t = trimArgs(start, end);
				const vf = h ? ['-vf', `scale=-2:min(ih\\,${h})`] : [];
				const video =
					f === 'webm'
						? [
								'-c:v',
								'libvpx',
								'-crf',
								String(CRF.vp8[q]),
								'-b:v',
								'2M',
								'-deadline',
								'realtime',
								'-cpu-used',
								'5'
							]
						: [
								'-c:v',
								'libx264',
								'-preset',
								'veryfast',
								'-crf',
								String(CRF.h264[q]),
								'-pix_fmt',
								'yuv420p'
							];
				const audio = noAudio
					? ['-an']
					: f === 'webm'
						? ['-c:a', 'libvorbis']
						: ['-c:a', 'aac', '-b:a', '128k'];
				const extra = f === 'mp4' ? ['-movflags', '+faststart'] : [];
				return {
					ext: f,
					mime: FORMATS[f].mime,
					args: (i, o) => [...t.pre, '-i', i, ...t.post, ...vf, ...video, ...audio, ...extra, o]
				};
			},
			(file, ext) => `${baseName(file.name, 'video')}.${ext}`
		);
	}
</script>

<div class="fields">
	<label class="field">
		Format hasil
		<select bind:value={format} disabled={job.busy}>
			{#each Object.entries(FORMATS) as [id, f] (id)}<option value={id}>{f.name}</option>{/each}
		</select>
	</label>
	<label class="field">
		Kualitas
		<select bind:value={quality} disabled={job.busy}>
			{#each Object.entries(QUALITY) as [id, n] (id)}<option value={id}>{n}</option>{/each}
		</select>
	</label>
	<label class="field">
		Tinggi maksimum
		<select bind:value={height} disabled={job.busy}>
			<option value={0}>Ukuran asli</option>
			<option value={1080}>1080p</option>
			<option value={720}>720p</option>
			<option value={480}>480p</option>
			<option value={360}>360p</option>
		</select>
	</label>
	<TrimFields bind:start bind:end />
	<label class="field check">
		<input type="checkbox" bind:checked={mute} disabled={job.busy} /> Hapus suara
	</label>
</div>

<MediaPanel
	{job}
	accept="video/*"
	accepts={(f: File) => f.type.startsWith('video/')}
	label="Pilih file video"
	runLabel="Konversi / kompres"
	onrun={run}
	zipName="video.zip"
/>
<p class="muted">
	Pemrosesan berjalan di browser, jadi lebih lambat dari aplikasi desktop. Untuk video besar, pilih
	resolusi lebih rendah atau potong durasinya.
</p>
