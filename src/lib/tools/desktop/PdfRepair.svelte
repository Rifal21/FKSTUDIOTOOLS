<script lang="ts">
	import NativeJob from './NativeJob.svelte';

	let linearize = $state(false);
	let compact = $state(false);
</script>

<NativeJob
	engines={['qpdf']}
	command="pdf_repair"
	extensions={['pdf']}
	output="save"
	saveExt="pdf"
	suffix="-diperbaiki"
	options={() => ({ linearize, compact })}
	pickLabel="Pilih file PDF"
	actionLabel="Perbaiki PDF"
	busyLabel="Memperbaiki…"
>
	{#snippet controls()}
		<label class="field check">
			<input type="checkbox" bind:checked={linearize} />
			Optimalkan untuk dibuka cepat di web (halaman pertama tampil lebih dulu)
		</label>
		<label class="field check">
			<input type="checkbox" bind:checked={compact} />
			Padatkan struktur berkas agar sedikit lebih kecil
		</label>
	{/snippet}
</NativeJob>
<p class="muted">
	Berguna saat PDF tidak mau dibuka, tertulis rusak, atau terpotong. Struktur berkas dibangun ulang
	dari isi yang masih terbaca. Isi yang benar-benar hilang tidak bisa dikembalikan, dan PDF yang
	dikunci perlu dibuka kuncinya dulu.
</p>
