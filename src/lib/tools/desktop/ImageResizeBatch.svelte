<script lang="ts">
	import type { JobResult } from '#lib/platform.js';
	import { formatBytes } from '#lib/utils/file.js';
	import NativeJob from './NativeJob.svelte';
	import { IMAGE_IN, IMAGE_OUT, LOSSY } from './formats.js';

	const MODES: [string, string][] = [
		['width', 'Lebar'],
		['height', 'Tinggi'],
		['percent', 'Persen'],
		['box', 'Kotak']
	];

	let mode = $state('width');
	let width = $state<number | null>(1280);
	let height = $state<number | null>(720);
	let percent = $state(50);
	let noUpscale = $state(true);
	let format = $state('same');
	let quality = $state(88);
	let strip = $state(false);

	const showQuality = $derived(format === 'same' || LOSSY.includes(format));
</script>

<NativeJob
	engines={['imagemagick']}
	command="image_resize"
	extensions={IMAGE_IN}
	multiple
	output="folder"
	noun="gambar"
	options={() => ({
		mode,
		width: width || 0,
		height: height || 0,
		percent,
		noUpscale,
		format,
		quality,
		strip
	})}
	canRun={() =>
		mode === 'percent' ||
		(mode === 'width' && !!width) ||
		(mode === 'height' && !!height) ||
		(mode === 'box' && !!width && !!height)}
	summary={(r: JobResult) => {
		const before = r.outputs.reduce((n, o) => n + o.bytes_in, 0);
		const after = r.outputs.reduce((n, o) => n + o.bytes_out, 0);
		return r.outputs.length ? `Total ${formatBytes(before)} menjadi ${formatBytes(after)}.` : '';
	}}
	pickLabel="Pilih gambar"
	actionLabel="Ubah ukuran"
	busyLabel="Mengubah ukuran…"
>
	{#snippet controls()}
		<div class="field wide">
			Cara menentukan ukuran
			<div class="seg" role="group" aria-label="Cara menentukan ukuran">
				{#each MODES as [id, label] (id)}
					<button type="button" aria-pressed={mode === id} onclick={() => (mode = id)}>
						{label}
					</button>
				{/each}
			</div>
		</div>
		{#if mode === 'width' || mode === 'box'}
			<label class="field">
				Lebar (piksel)
				<input type="number" min="1" max="20000" bind:value={width} />
			</label>
		{/if}
		{#if mode === 'height' || mode === 'box'}
			<label class="field">
				Tinggi (piksel)
				<input type="number" min="1" max="20000" bind:value={height} />
			</label>
		{/if}
		{#if mode === 'percent'}
			<label class="field">
				Persen dari ukuran asli: {percent}%
				<input type="range" min="5" max="400" step="5" bind:value={percent} />
			</label>
		{/if}
		<label class="field">
			Format hasil
			<select bind:value={format}>
				<option value="same">Sama seperti tiap gambar asal</option>
				{#each IMAGE_OUT as [key, label] (key)}
					<option value={key}>{label}</option>
				{/each}
			</select>
		</label>
		{#if showQuality}
			<label class="field">
				Kualitas: {quality}%
				<input type="range" min="10" max="100" bind:value={quality} />
			</label>
		{/if}
		<label class="field check">
			<input type="checkbox" bind:checked={noUpscale} />
			Jangan perbesar gambar yang sudah lebih kecil
		</label>
		<label class="field check">
			<input type="checkbox" bind:checked={strip} />
			Hapus metadata (EXIF, lokasi GPS, profil kamera)
		</label>
	{/snippet}
</NativeJob>
<p class="muted">
	Cocok untuk ratusan foto sekaligus, termasuk HEIC dan TIFF. Nama hasil memuat ukurannya, misalnya
	foto-1280w.jpg, dan tidak pernah menimpa file yang sudah ada.
</p>

<style>
	.wide {
		grid-column: 1 / -1;
	}
</style>
