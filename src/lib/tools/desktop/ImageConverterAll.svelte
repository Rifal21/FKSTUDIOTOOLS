<script lang="ts">
	import type { JobResult } from '#lib/platform.js';
	import { formatBytes } from '#lib/utils/file.js';
	import NativeJob from './NativeJob.svelte';
	import { IMAGE_IN, IMAGE_OUT, LOSSY } from './formats.js';

	let format = $state('jpg');
	let quality = $state(85);
	let maxWidth = $state(0);
	let strip = $state(false);
</script>

<NativeJob
	engines={['imagemagick']}
	command="image_convert"
	extensions={IMAGE_IN}
	multiple
	output="folder"
	noun="gambar"
	options={() => ({ format, quality, maxWidth: maxWidth || 0, strip })}
	summary={(r: JobResult) => {
		const before = r.outputs.reduce((n, o) => n + o.bytes_in, 0);
		const after = r.outputs.reduce((n, o) => n + o.bytes_out, 0);
		return r.outputs.length ? `Total ${formatBytes(before)} menjadi ${formatBytes(after)}.` : '';
	}}
	pickLabel="Pilih gambar"
	actionLabel="Ubah gambar"
	busyLabel="Mengubah gambar…"
>
	{#snippet controls()}
		<label class="field">
			Format hasil
			<select bind:value={format}>
				{#each IMAGE_OUT as [key, label] (key)}
					<option value={key}>{label}</option>
				{/each}
			</select>
		</label>
		{#if LOSSY.includes(format)}
			<label class="field">
				Kualitas: {quality}%
				<input type="range" min="10" max="100" bind:value={quality} />
			</label>
		{/if}
		<label class="field">
			Lebar maksimum (px)
			<input
				type="number"
				min="0"
				max="20000"
				placeholder="0 = ukuran asli"
				bind:value={maxWidth}
			/>
		</label>
		<label class="field check">
			<input type="checkbox" bind:checked={strip} />
			Hapus metadata (EXIF, lokasi GPS, profil kamera)
		</label>
	{/snippet}
</NativeJob>
<p class="muted">
	Bisa memilih banyak gambar sekaligus. Hasil disimpan ke folder yang kamu pilih tanpa menimpa file
	yang sudah ada. Gambar yang lebih kecil dari lebar maksimum tidak diperbesar.
</p>
