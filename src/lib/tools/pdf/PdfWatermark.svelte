<script lang="ts">
	import DropZone from '#lib/components/DropZone.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { baseName, errorMessage } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import { parsePageRanges } from './pageRange.js';
	import { loadPdf, savePdf } from './pdfUtils.js';
	import { addTextWatermark } from './stamp.js';

	let file = $state<File | null>(null);
	let total = $state(0);
	let text = $state('');
	let size = $state(64);
	let opacity = $state(25);
	let color = $state('#7a7a7a');
	let angle = $state(45);
	let tile = $state(false);
	let ranges = $state('');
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

	async function run() {
		if (!file) return;
		busy = true;
		error = '';
		results = [];
		try {
			const pages = parsePageRanges(ranges, total);
			const doc = await loadPdf(file);
			await addTextWatermark(doc, {
				text,
				size,
				opacity: opacity / 100,
				color,
				angle,
				tile,
				pages
			});
			results = [
				{
					name: `${baseName(file.name, 'dokumen')}-watermark.pdf`,
					blob: await savePdf(doc),
					note: `${pages.length} halaman diberi watermark`
				}
			];
		} catch (e) {
			error = errorMessage(e);
		} finally {
			busy = false;
		}
	}
</script>

<DropZone accept="application/pdf,.pdf" multiple={false} label="Pilih file PDF" onfiles={pick} />
{#if file && total}<p class="muted">{file.name}, {total} halaman</p>{/if}
{#if error && !total}<p class="err" role="alert">{error}</p>{/if}

{#if file && total}
	<div class="fields">
		<label class="field wide">
			Teks watermark
			<input
				type="text"
				bind:value={text}
				placeholder="Contoh: RAHASIA, DRAFT, atau nama perusahaan"
				maxlength="60"
				disabled={busy}
			/>
		</label>
		<label class="field">
			Ukuran huruf: {size} pt
			<input type="range" min="16" max="160" bind:value={size} disabled={busy} />
		</label>
		<label class="field">
			Kepekatan: {opacity}%
			<input type="range" min="5" max="100" step="5" bind:value={opacity} disabled={busy} />
		</label>
		<label class="field">
			Arah tulisan
			<select bind:value={angle} disabled={busy}>
				<option value={45}>Diagonal naik</option>
				<option value={0}>Mendatar</option>
				<option value={90}>Tegak</option>
			</select>
		</label>
		<label class="field">
			Warna
			<input type="color" bind:value={color} disabled={busy} aria-label="Warna watermark" />
		</label>
		<label class="field">
			Halaman
			<input
				type="text"
				bind:value={ranges}
				placeholder="Kosong = semua. Contoh: 1-3, 5, 8-"
				disabled={busy}
			/>
		</label>
		<label class="field check">
			<input type="checkbox" bind:checked={tile} disabled={busy} />
			Ulangi memenuhi halaman
		</label>
	</div>
	<p class="muted">
		Watermark ditempel di atas isi halaman. Huruf Latin saja yang didukung. PDF yang dikunci tidak
		bisa diproses.
	</p>

	<div class="actions">
		<button class="btn primary" onclick={run} disabled={busy || !text.trim()}>
			{busy ? 'Menempelkan…' : 'Beri watermark'}
		</button>
	</div>
	{#if error}<p class="err" role="alert">{error}</p>{/if}
{/if}

<ResultList files={results} />

<style>
	.wide {
		grid-column: 1 / -1;
	}
	input[type='color'] {
		width: 100%;
		height: 44px;
		padding: 2px;
		background: var(--field);
		border: 1.5px solid var(--border-strong);
		border-radius: var(--r-field);
		cursor: pointer;
	}
</style>
