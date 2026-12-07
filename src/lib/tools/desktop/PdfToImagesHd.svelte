<script lang="ts">
	import type { JobResult } from '#lib/platform.js';
	import NativeJob from './NativeJob.svelte';

	let format = $state('png');
	let dpi = $state(300);
	let first = $state<number | null>(null);
	let last = $state<number | null>(null);
</script>

<NativeJob
	engines={['poppler']}
	command="pdf_to_images"
	extensions={['pdf']}
	output="folder"
	noun="halaman"
	options={() => ({ format, dpi, first: first || null, last: last || null })}
	summary={(r: JobResult) =>
		r.outputs.length ? 'Disimpan di folder baru di dalam folder pilihanmu.' : ''}
	pickLabel="Pilih file PDF"
	actionLabel="Ubah ke gambar"
	busyLabel="Membuat gambar…"
>
	{#snippet controls()}
		<label class="field">
			Format
			<select bind:value={format}>
				<option value="png">PNG, tanpa kehilangan</option>
				<option value="jpeg">JPG, lebih kecil</option>
			</select>
		</label>
		<label class="field">
			Resolusi
			<select bind:value={dpi}>
				<option value={96}>96 dpi (layar)</option>
				<option value={150}>150 dpi</option>
				<option value={300}>300 dpi (cetak)</option>
				<option value={600}>600 dpi (sangat besar)</option>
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
	Setiap halaman menjadi satu gambar di folder baru bernama sesuai PDF-nya. Kosongkan halaman untuk
	mengubah semuanya.
</p>
