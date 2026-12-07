<script lang="ts">
	import NativeJob from './NativeJob.svelte';
</script>

<NativeJob
	engine="libreoffice"
	command="office_to_pdf"
	extensions={[
		'doc',
		'docx',
		'odt',
		'rtf',
		'txt',
		'xls',
		'xlsx',
		'ods',
		'csv',
		'ppt',
		'pptx',
		'odp'
	]}
	pickLabel="Pilih dokumen"
	actionLabel="Ubah ke PDF"
	busyLabel="Mengubah ke PDF…"
/>
<p class="muted">
	Mendukung Word, Excel, PowerPoint, dan format LibreOffice. Hasil mengikuti tata letak yang dibaca
	LibreOffice, jadi dokumen dengan huruf khusus bisa tampil sedikit berbeda dari di Microsoft
	Office.
</p>
