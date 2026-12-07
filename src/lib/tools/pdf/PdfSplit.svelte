<script lang="ts">
	import DropZone from '#lib/components/DropZone.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { baseName, errorMessage } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import { parsePageRanges } from './pageRange.js';
	import { extractPages, loadPdf, savePdf } from './pdfUtils.js';

	let file = $state<File | null>(null);
	let total = $state(0);
	let mode = $state<'extract' | 'each' | 'chunk'>('extract');
	let ranges = $state('');
	let chunk = $state(5);
	let busy = $state(false);
	let error = $state('');
	let results = $state.raw<OutFile[]>([]);

	async function pick(files: File[]) {
		const f = files.find((x) => x.type === 'application/pdf' || /\.pdf$/i.test(x.name));
		if (!f) return;
		file = f;
		results = [];
		error = '';
		total = 0;
		try {
			total = (await loadPdf(f)).getPageCount();
		} catch (e) {
			error = errorMessage(e);
			file = null;
		}
	}

	async function split() {
		if (!file) return;
		busy = true;
		error = '';
		results = [];
		try {
			const src = await loadPdf(file);
			const base = baseName(file.name, 'dokumen');
			const out: OutFile[] = [];
			if (mode === 'extract') {
				const pages = parsePageRanges(ranges, total);
				out.push({
					name: `${base}-halaman.pdf`,
					blob: await savePdf(
						await extractPages(
							src,
							pages.map((p) => p - 1)
						)
					)
				});
			} else {
				const size = mode === 'each' ? 1 : Math.max(1, Math.floor(chunk) || 1);
				const width = String(total).length;
				for (let s = 0; s < total; s += size) {
					const e = Math.min(total, s + size);
					const idx = Array.from({ length: e - s }, (_, k) => s + k);
					const label = size === 1 ? String(s + 1).padStart(width, '0') : `${s + 1}-${e}`;
					out.push({
						name: `${base}-${label}.pdf`,
						blob: await savePdf(await extractPages(src, idx))
					});
				}
			}
			results = out;
		} catch (e) {
			error = errorMessage(e);
		} finally {
			busy = false;
		}
	}
</script>

<DropZone accept="application/pdf,.pdf" multiple={false} label="Pilih file PDF" onfiles={pick} />
{#if file && total}<p class="muted">{file.name}, {total} halaman</p>{/if}

{#if file && total}
	<div class="fields">
		<label class="field">
			Mode
			<select bind:value={mode}>
				<option value="extract">Ambil halaman tertentu</option>
				<option value="each">Pisah setiap halaman</option>
				<option value="chunk">Bagi per N halaman</option>
			</select>
		</label>
		{#if mode === 'extract'}
			<label class="field">
				Halaman
				<input bind:value={ranges} placeholder="mis. 1-3, 5, 8- (kosong = semua)" />
			</label>
		{:else if mode === 'chunk'}
			<label class="field">
				Halaman per file
				<input type="number" min="1" max={total} bind:value={chunk} />
			</label>
		{/if}
	</div>
	<div class="actions">
		<button class="btn primary" onclick={split} disabled={busy}>
			{busy ? 'Memproses…' : 'Proses'}
		</button>
	</div>
{/if}
{#if error}<p class="err" role="alert">{error}</p>{/if}
<ResultList files={results} zipName="pdf-terpisah.zip" />
