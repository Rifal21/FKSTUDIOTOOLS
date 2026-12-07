<script lang="ts">
	import MediaPanel from '#lib/components/MediaPanel.svelte';
	import TrimFields from '#lib/components/TrimFields.svelte';
	import { baseName } from '#lib/utils/file.js';
	import { MediaJob, type Plan } from './MediaJob.svelte.js';
	import { trimArgs } from './trim.js';

	const job = new MediaJob();
	let fps = $state(12);
	let width = $state(480);
	let start = $state('');
	let end = $state('');

	function run() {
		const r = fps;
		const w = width;
		void job.run(
			(): Plan => {
				const t = trimArgs(start, end);
				const vf = `fps=${r},scale=min(${w}\\,iw):-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`;
				return {
					ext: 'gif',
					mime: 'image/gif',
					args: (i, o) => [...t.pre, '-i', i, ...t.post, '-vf', vf, '-loop', '0', o]
				};
			},
			(file, ext) => `${baseName(file.name, 'animasi')}.${ext}`
		);
	}
</script>

<div class="fields">
	<label class="field">
		Frame per detik: {fps}
		<input type="range" min="5" max="24" bind:value={fps} disabled={job.busy} />
	</label>
	<label class="field">
		Lebar: {width}px
		<input type="range" min="160" max="720" step="40" bind:value={width} disabled={job.busy} />
	</label>
	<TrimFields bind:start bind:end />
</div>

<MediaPanel
	{job}
	accept="video/*"
	accepts={(f: File) => f.type.startsWith('video/')}
	label="Pilih file video"
	runLabel="Buat GIF"
	onrun={run}
	zipName="gif.zip"
/>
<p class="muted">
	GIF cepat membengkak. Potong ke beberapa detik saja dan kecilkan lebar untuk hasil yang ringan.
</p>
