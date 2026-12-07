<script lang="ts">
	import DropZone from '#lib/components/DropZone.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { baseName, errorMessage } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import {
		NUMBER_FORMATS,
		pageNumberLabel,
		type FooterAnchor,
		type NumberFormat
	} from './pageDraw.js';
	import { loadPdf, savePdf } from './pdfUtils.js';
	import { addPageNumbers } from './stamp.js';

	const POSITIONS: [FooterAnchor, string][] = [
		['bc', 'Bawah tengah'],
		['br', 'Bawah kanan'],
		['bl', 'Bawah kiri'],
		['tc', 'Atas tengah'],
		['tr', 'Atas kanan'],
		['tl', 'Atas kiri']
	];

	let file = $state<File | null>(null);
	let total = $state(0);
	let format = $state<NumberFormat>('plain');
	let anchor = $state<FooterAnchor>('bc');
	let start = $state(1);
	let fromPage = $state(1);
	let fontSize = $state(11);
	let margin = $state(28);
	let busy = $state(false);
	let error = $state('');
	let results = $state.raw<OutFile[]>([]);

	const last = $derived(start + Math.max(0, total - fromPage));
	const sample = $derived(pageNumberLabel(format, start, last));

	async function pick(files: File[]) {
		const f = files.find((x) => x.type === 'application/pdf' || /\.pdf$/i.test(x.name));
		if (!f) return;
		file = f;
		results = [];
		error = '';
		total = 0;
		try {
			total = (await loadPdf(f)).getPageCount();
			fromPage = 1;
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
			const doc = await loadPdf(file);
			const n = await addPageNumbers(doc, {
				format,
				anchor,
				start: Math.floor(start),
				fromPage,
				fontSize,
				margin
			});
			results = [
				{
					name: `${baseName(file.name, 'dokumen')}-bernomor.pdf`,
					blob: await savePdf(doc),
					note: `${n} halaman diberi nomor`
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
		<label class="field">
			Bentuk nomor
			<select bind:value={format} disabled={busy}>
				{#each NUMBER_FORMATS as f (f.id)}
					<option value={f.id}>{f.label}</option>
				{/each}
			</select>
		</label>
		<label class="field">
			Posisi
			<select bind:value={anchor} disabled={busy}>
				{#each POSITIONS as [id, label] (id)}
					<option value={id}>{label}</option>
				{/each}
			</select>
		</label>
		<label class="field">
			Mulai diberi nomor dari halaman
			<input type="number" min="1" max={total} bind:value={fromPage} disabled={busy} />
			<small>Halaman sebelumnya dibiarkan tanpa nomor, cocok untuk sampul.</small>
		</label>
		<label class="field">
			Angka pertama
			<input type="number" min="0" max="99999" bind:value={start} disabled={busy} />
		</label>
		<label class="field">
			Ukuran huruf: {fontSize} pt
			<input type="range" min="7" max="24" bind:value={fontSize} disabled={busy} />
		</label>
		<label class="field">
			Jarak dari tepi: {margin} pt
			<input type="range" min="10" max="80" bind:value={margin} disabled={busy} />
		</label>
	</div>
	<p class="muted">
		Contoh tulisan pada halaman pertama yang diberi nomor: <strong>{sample}</strong>
	</p>

	<div class="actions">
		<button class="btn primary" onclick={run} disabled={busy}>
			{busy ? 'Menambahkan nomor…' : 'Beri nomor halaman'}
		</button>
	</div>
	{#if error}<p class="err" role="alert">{error}</p>{/if}
{/if}

<ResultList files={results} />
