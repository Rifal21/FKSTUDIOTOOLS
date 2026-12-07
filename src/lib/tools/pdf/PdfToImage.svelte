<script lang="ts">
	import DropZone from '#lib/components/DropZone.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { baseName, errorMessage } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import { parsePageRanges } from './pageRange.js';
	import { loadPdfjs } from './pdfUtils.js';

	let file = $state<File | null>(null);
	let format = $state<'png' | 'jpeg'>('png');
	let dpi = $state(150);
	let ranges = $state('');
	let busy = $state(false);
	let progress = $state('');
	let error = $state('');
	let results = $state.raw<OutFile[]>([]);

	async function convert() {
		if (!file) return;
		busy = true;
		error = '';
		results = [];
		let task: { destroy: () => Promise<void> } | undefined;
		try {
			const pdfjs = await loadPdfjs();
			const loading = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
			task = loading;
			const doc = await loading.promise;
			const pages = parsePageRanges(ranges, doc.numPages);
			const base = baseName(file.name, 'dokumen');
			const width = String(doc.numPages).length;
			const mime = format === 'png' ? 'image/png' : 'image/jpeg';
			const out: OutFile[] = [];
			for (const [k, n] of pages.entries()) {
				progress = `Halaman ${n} (${k + 1}/${pages.length})`;
				const page = await doc.getPage(n);
				const viewport = page.getViewport({ scale: dpi / 72 });
				const canvas = document.createElement('canvas');
				canvas.width = Math.ceil(viewport.width);
				canvas.height = Math.ceil(viewport.height);
				await page.render({ canvas, viewport, background: '#ffffff' }).promise;
				const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, mime, 0.92));
				canvas.width = canvas.height = 0; // lepas memori kanvas
				page.cleanup();
				if (!blob) throw new Error(`Gagal membuat gambar untuk halaman ${n}.`);
				out.push({
					name: `${base}-${String(n).padStart(width, '0')}.${format === 'png' ? 'png' : 'jpg'}`,
					blob
				});
			}
			results = out;
		} catch (e) {
			const msg = errorMessage(e);
			error = /password/i.test(msg) ? 'PDF ini dikunci dengan password.' : msg;
		} finally {
			await task?.destroy();
			busy = false;
			progress = '';
		}
	}
</script>

<DropZone
	accept="application/pdf,.pdf"
	multiple={false}
	label="Pilih file PDF"
	onfiles={(f: File[]) => {
		file = f[0];
		results = [];
	}}
/>
{#if file}<p class="muted">{file.name}</p>{/if}

<div class="fields">
	<label class="field">
		Format
		<select bind:value={format}>
			<option value="png">PNG (tajam, file besar)</option>
			<option value="jpeg">JPG (file lebih kecil)</option>
		</select>
	</label>
	<label class="field">
		Resolusi
		<select bind:value={dpi}>
			<option value={72}>72 DPI (layar)</option>
			<option value={150}>150 DPI (standar)</option>
			<option value={200}>200 DPI</option>
			<option value={300}>300 DPI (cetak)</option>
		</select>
	</label>
	<label class="field">
		Halaman
		<input bind:value={ranges} placeholder="kosong = semua, mis. 1-3, 5" />
	</label>
</div>

<div class="actions">
	<button class="btn primary" onclick={convert} disabled={busy || !file}>
		{busy ? 'Memproses…' : 'Konversi ke gambar'}
	</button>
</div>
<p aria-live="polite" class="muted">{progress}</p>
{#if error}<p class="err" role="alert">{error}</p>{/if}
<ResultList files={results} zipName="halaman-pdf.zip" />
