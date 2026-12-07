<script lang="ts">
	import { describeSavings, type JobResult } from '#lib/platform.js';
	import NativeJob from './NativeJob.svelte';

	let preset = $state('ebook');
</script>

<NativeJob
	engines={['ghostscript']}
	command="pdf_compress"
	extensions={['pdf']}
	output="save"
	saveExt="pdf"
	pickLabel="Pilih file PDF"
	actionLabel="Kompres PDF"
	busyLabel="Mengompres…"
	suffix="-kecil"
	options={() => ({ preset })}
	summary={(r: JobResult) =>
		r.outputs[0] ? describeSavings(r.outputs[0].bytes_in, r.outputs[0].bytes_out) : ''}
>
	{#snippet controls()}
		<label class="field">
			Tingkat kompresi
			<select bind:value={preset}>
				<option value="screen">Terkecil (gambar 72 dpi, untuk dibaca di layar)</option>
				<option value="ebook">Seimbang (gambar 150 dpi)</option>
				<option value="printer">Kualitas tinggi (gambar 300 dpi, untuk dicetak)</option>
			</select>
		</label>
	{/snippet}
</NativeJob>
<p class="muted">
	Gambar di dalam PDF diperkecil, teks tetap tajam. Teks yang sudah berupa gambar hasil pindai tidak
	menjadi lebih kecil banyak.
</p>
