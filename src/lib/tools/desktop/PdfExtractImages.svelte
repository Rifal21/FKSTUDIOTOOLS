<script lang="ts">
	import type { JobResult } from '#lib/platform.js';
	import NativeJob from './NativeJob.svelte';

	let format = $state('original');
	let first = $state<number | null>(null);
	let last = $state<number | null>(null);
</script>

<NativeJob
	engines={['poppler']}
	command="pdf_extract_images"
	extensions={['pdf']}
	output="folder"
	noun="gambar"
	options={() => ({ format, first: first || null, last: last || null })}
	summary={(r: JobResult) =>
		r.outputs.length ? 'Disimpan di folder baru di dalam folder pilihanmu.' : ''}
	pickLabel="Pilih file PDF"
	actionLabel="Ekstrak gambar"
	busyLabel="Mengekstrak gambar…"
>
	{#snippet controls()}
		<label class="field">
			Format
			<select bind:value={format}>
				<option value="original">Asli (JPG tetap JPG, tanpa dikompres ulang)</option>
				<option value="png">Semua jadi PNG</option>
			</select>
		</label>
		<label class="field">
			Dari halaman
			<input type="number" min="1" placeholder="awal" bind:value={first} />
		</label>
		<label class="field">
			Sampai halaman
			<input type="number" min="1" placeholder="akhir" bind:value={last} />
		</label>
	{/snippet}
</NativeJob>
<p class="muted">
	Mengambil gambar yang tertanam di dalam PDF dengan ukuran aslinya, bukan tangkapan halaman. Gambar
	yang punya latar transparan bisa menghasilkan dua file, satu untuk gambar dan satu untuk
	topengnya. Untuk mengubah halaman utuh menjadi gambar, pakai PDF ke Gambar.
</p>
