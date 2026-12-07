<script lang="ts">
	import { degrees } from 'pdf-lib';
	import DropZone from '#lib/components/DropZone.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { baseName, errorMessage } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import { parsePageRanges } from './pageRange.js';
	import { extractPages, loadPdf, savePdf } from './pdfUtils.js';

	let file = $state<File | null>(null);
	let total = $state(0);
	let order = $state('');
	let rotation = $state(0);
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

	async function apply() {
		if (!file) return;
		busy = true;
		error = '';
		results = [];
		try {
			const src = await loadPdf(file);
			const pages = parsePageRanges(order, total);
			const doc = await extractPages(
				src,
				pages.map((p) => p - 1)
			);
			if (rotation) {
				for (const page of doc.getPages()) {
					page.setRotation(degrees((page.getRotation().angle + rotation) % 360));
				}
			}
			results = [
				{ name: `${baseName(file.name, 'dokumen')}-diatur.pdf`, blob: await savePdf(doc) }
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

{#if file && total}
	<div class="fields">
		<label class="field">
			Halaman di hasil, sesuai urutan
			<input bind:value={order} placeholder="mis. 3,1,2 atau 1-4, 7 (kosong = semua)" />
			<small>
				Halaman yang tidak ditulis akan dihapus. Menulis angka dua kali menggandakan halaman.
			</small>
		</label>
		<label class="field">
			Putar semua halaman
			<select bind:value={rotation}>
				<option value={0}>Tidak diputar</option>
				<option value={90}>90° searah jarum jam</option>
				<option value={180}>180°</option>
				<option value={270}>90° berlawanan arah jarum jam</option>
			</select>
		</label>
	</div>
	<div class="actions">
		<button class="btn primary" onclick={apply} disabled={busy}>
			{busy ? 'Memproses…' : 'Terapkan'}
		</button>
	</div>
{/if}
{#if error}<p class="err" role="alert">{error}</p>{/if}
<ResultList files={results} />
