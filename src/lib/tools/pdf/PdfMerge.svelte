<script lang="ts">
	import { PDFDocument } from 'pdf-lib';
	import DropZone from '#lib/components/DropZone.svelte';
	import FileOrderList from '#lib/components/FileOrderList.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { errorMessage } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import { loadPdf, savePdf } from './pdfUtils.js';

	let files = $state<File[]>([]);
	let busy = $state(false);
	let error = $state('');
	let results = $state.raw<OutFile[]>([]);

	const isPdf = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

	async function merge() {
		busy = true;
		error = '';
		results = [];
		try {
			const out = await PDFDocument.create();
			for (const f of files) {
				const src = await loadPdf(f);
				const pages = await out.copyPages(src, src.getPageIndices());
				pages.forEach((p) => out.addPage(p));
			}
			results = [{ name: 'gabungan.pdf', blob: await savePdf(out) }];
		} catch (e) {
			error = errorMessage(e);
		} finally {
			busy = false;
		}
	}
</script>

<DropZone
	accept="application/pdf,.pdf"
	label="Pilih file PDF"
	onfiles={(f: File[]) => files.push(...f.filter(isPdf))}
/>
<FileOrderList bind:files sortable disabled={busy} />
{#if files.length}<p class="muted">Urutan daftar = urutan di PDF hasil.</p>{/if}

<div class="actions">
	<button class="btn primary" onclick={merge} disabled={busy || files.length < 2}>
		{busy ? 'Menggabungkan…' : `Gabungkan ${files.length || ''} PDF`}
	</button>
	{#if files.length === 1}<small class="muted">Tambahkan minimal satu PDF lagi.</small>{/if}
</div>
{#if error}<p class="err" role="alert">{error}</p>{/if}
<ResultList files={results} />
