<script lang="ts">
	import NativeJob from './NativeJob.svelte';
</script>

<NativeJob
	engines={['libreoffice']}
	command="pdf_to_word"
	extensions={['pdf']}
	output="save"
	saveExt="docx"
	pickLabel="Pilih file PDF"
	actionLabel="Ubah ke Word"
	busyLabel="Mengubah ke Word…"
/>
<p class="muted">
	Teks dan gambar diambil dari PDF, tetapi tata letak kompleks (kolom, tabel rumit, huruf khusus)
	bisa bergeser dan perlu dirapikan di Word. PDF hasil pindai tidak bisa diubah karena isinya
	gambar, bukan teks.
</p>
