<script lang="ts">
	import NativeJob from './NativeJob.svelte';
	import { OFFICE_EXT } from './formats.js';
</script>

<NativeJob
	engines={['libreoffice']}
	command="document_convert"
	extensions={OFFICE_EXT}
	output="save"
	saveExt="pdf"
	options={() => ({ target: 'pdf' })}
	pickLabel="Pilih dokumen"
	actionLabel="Ubah ke PDF"
	busyLabel="Mengubah ke PDF…"
/>
<p class="muted">
	Mendukung Word, Excel, PowerPoint, dan format LibreOffice. Hasil mengikuti tata letak yang dibaca
	LibreOffice, jadi dokumen dengan huruf khusus bisa tampil sedikit berbeda dari di Microsoft
	Office.
</p>
