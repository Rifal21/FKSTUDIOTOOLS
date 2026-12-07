<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';
	import DropZone from '#lib/components/DropZone.svelte';
	import { baseName, downloadBlob, errorMessage } from '#lib/utils/file.js';
	import { loadPdfjs } from './pdfUtils.js';

	let name = $state('dokumen');
	let marks = $state(true);
	let busy = $state(false);
	let error = $state('');
	let pageTexts = $state.raw<string[]>([]);

	const output = $derived(
		marks
			? pageTexts.map((t, i) => `--- Halaman ${i + 1} ---\n${t}`).join('\n\n')
			: pageTexts.join('\n\n')
	);

	async function extract(files: File[]) {
		const file = files[0];
		name = baseName(file.name, 'dokumen');
		busy = true;
		error = '';
		pageTexts = [];
		let task: { destroy: () => Promise<void> } | undefined;
		try {
			const pdfjs = await loadPdfjs();
			const loading = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
			task = loading;
			const doc = await loading.promise;
			const pages: string[] = [];
			for (let n = 1; n <= doc.numPages; n++) {
				const page = await doc.getPage(n);
				const content = await page.getTextContent();
				pages.push(
					content.items
						.map((it) => ('str' in it ? it.str + (it.hasEOL ? '\n' : '') : ''))
						.join('')
						.trim()
				);
				page.cleanup();
			}
			pageTexts = pages;
			if (!pages.some(Boolean)) {
				error =
					'Tidak ada teks yang bisa diambil. PDF ini kemungkinan hasil scan, gunakan tool OCR.';
			}
		} catch (e) {
			const msg = errorMessage(e);
			error = /password/i.test(msg) ? 'PDF ini dikunci dengan password.' : msg;
		} finally {
			await task?.destroy();
			busy = false;
		}
	}
</script>

<DropZone accept="application/pdf,.pdf" multiple={false} label="Pilih file PDF" onfiles={extract} />

{#if busy}<p>Membaca PDF…</p>{/if}
{#if error}<p class="err" role="alert">{error}</p>{/if}

{#if pageTexts.some(Boolean)}
	<label class="field check" style="margin-top:1rem">
		<input type="checkbox" bind:checked={marks} /> Sertakan penanda halaman
	</label>
	<textarea readonly value={output} style="min-height:360px" aria-label="Teks hasil ekstraksi"
	></textarea>
	<div class="actions">
		<button
			class="btn primary"
			onclick={() =>
				downloadBlob(new Blob([output], { type: 'text/plain;charset=utf-8' }), name + '.txt')}
		>
			Unduh .txt
		</button>
		<CopyButton text={output} />
	</div>
{/if}
