<script lang="ts">
	import NativeJob from './NativeJob.svelte';
	import { OFFICE_EXT } from './formats.js';
</script>

<NativeJob
	engines={['libreoffice']}
	command="documents_to_pdf"
	extensions={OFFICE_EXT}
	multiple
	output="folder"
	noun="dokumen"
	pickLabel="Pilih dokumen"
	actionLabel="Ubah ke PDF"
	busyLabel="Mengubah ke PDF…"
/>
<p class="muted">
	Bisa memilih banyak dokumen sekaligus, hasilnya disimpan ke folder yang kamu pilih tanpa menimpa
	file yang sudah ada. Mendukung Word, Excel, PowerPoint, dan format LibreOffice. Hasil mengikuti
	tata letak yang dibaca LibreOffice, jadi dokumen dengan huruf khusus bisa tampil sedikit berbeda
	dari di Microsoft Office.
</p>
