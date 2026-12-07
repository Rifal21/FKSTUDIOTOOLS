<script lang="ts">
	import { describeSavings, type JobResult } from '#lib/platform.js';
	import NativeJob from './NativeJob.svelte';
	import { AUDIO_OUT, MEDIA_IN, VIDEO_OUT, isVideoFormat } from './formats.js';

	let format = $state('mp4');
	let quality = $state('seimbang');
	let maxHeight = $state(0);
	const video = $derived(isVideoFormat(format) && format !== 'gif');
</script>

<NativeJob
	engines={['ffmpeg']}
	command="media_convert"
	extensions={MEDIA_IN}
	output="save"
	saveExt={() => format}
	suffix="-baru"
	options={() => ({ format, quality, maxHeight: video ? maxHeight : 0 })}
	summary={(r: JobResult) =>
		r.outputs[0] ? describeSavings(r.outputs[0].bytes_in, r.outputs[0].bytes_out) : ''}
	pickLabel="Pilih video atau audio"
	actionLabel="Ubah"
	busyLabel="Mengubah…"
>
	{#snippet controls()}
		<label class="field">
			Format hasil
			<select bind:value={format}>
				<optgroup label="Video">
					{#each VIDEO_OUT as [key, label] (key)}
						<option value={key}>{label}</option>
					{/each}
				</optgroup>
				<optgroup label="Audio">
					{#each AUDIO_OUT as [key, label] (key)}
						<option value={key}>{label}</option>
					{/each}
				</optgroup>
			</select>
		</label>
		{#if format !== 'flac' && format !== 'wav'}
			<label class="field">
				Kualitas
				<select bind:value={quality}>
					<option value="tinggi">Tinggi (file lebih besar)</option>
					<option value="seimbang">Seimbang</option>
					<option value="kecil">Kecil (file paling ringan)</option>
				</select>
			</label>
		{/if}
		{#if video}
			<label class="field">
				Tinggi maksimum
				<select bind:value={maxHeight}>
					<option value={0}>Ukuran asli</option>
					<option value={1080}>1080p</option>
					<option value={720}>720p</option>
					<option value={480}>480p</option>
				</select>
			</label>
		{/if}
	{/snippet}
</NativeJob>
<p class="muted">
	Memakai ffmpeg di komputermu, jadi jauh lebih cepat dari versi web dan tidak dibatasi memori
	browser. Video yang lebih kecil dari tinggi maksimum tidak diperbesar.
</p>
