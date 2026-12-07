<script lang="ts">
	import MediaPanel from '#lib/components/MediaPanel.svelte';
	import TrimFields from '#lib/components/TrimFields.svelte';
	import { baseName } from '#lib/utils/file.js';
	import { MediaJob, type Plan } from './MediaJob.svelte.js';
	import { trimArgs } from './trim.js';

	type Fmt = 'mp3' | 'm4a' | 'ogg' | 'wav' | 'flac';
	const FORMATS: Record<Fmt, { name: string; codec: string[]; mime: string; lossy: boolean }> = {
		mp3: { name: 'MP3', codec: ['-c:a', 'libmp3lame'], mime: 'audio/mpeg', lossy: true },
		m4a: { name: 'M4A (AAC)', codec: ['-c:a', 'aac'], mime: 'audio/mp4', lossy: true },
		ogg: { name: 'OGG (Vorbis)', codec: ['-c:a', 'libvorbis'], mime: 'audio/ogg', lossy: true },
		wav: { name: 'WAV', codec: ['-c:a', 'pcm_s16le'], mime: 'audio/wav', lossy: false },
		flac: { name: 'FLAC', codec: ['-c:a', 'flac'], mime: 'audio/flac', lossy: false }
	};

	const job = new MediaJob();
	let format = $state<Fmt>('mp3');
	let bitrate = $state(192);
	let start = $state('');
	let end = $state('');

	const cfg = $derived(FORMATS[format]);

	function run() {
		const f = format;
		const br = bitrate;
		const c = FORMATS[f];
		void job.run(
			(): Plan => {
				const t = trimArgs(start, end);
				return {
					ext: f,
					mime: c.mime,
					args: (i, o) => [
						...t.pre,
						'-i',
						i,
						...t.post,
						'-vn',
						...c.codec,
						...(c.lossy ? ['-b:a', `${br}k`] : []),
						o
					]
				};
			},
			(file, ext) => `${baseName(file.name, 'audio')}.${ext}`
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
		Bitrate: {cfg.lossy ? `${bitrate} kbps` : 'tanpa kompresi lossy'}
		<input
			type="range"
			min="64"
			max="320"
			step="32"
			bind:value={bitrate}
			disabled={!cfg.lossy || job.busy}
		/>
	</label>
	<TrimFields bind:start bind:end />
</div>

<MediaPanel
	{job}
	accept="audio/*,video/*"
	accepts={(f: File) => f.type.startsWith('audio/') || f.type.startsWith('video/')}
	label="Pilih file audio atau video"
	runLabel="Konversi"
	onrun={run}
	zipName="audio.zip"
/>
<p class="muted">Memilih file video akan mengekstrak suaranya saja.</p>
