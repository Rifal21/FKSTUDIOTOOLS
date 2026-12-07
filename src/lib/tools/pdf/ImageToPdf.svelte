<script lang="ts">
	import { PDFDocument, PageSizes } from 'pdf-lib';
	import DropZone from '#lib/components/DropZone.svelte';
	import FileOrderList from '#lib/components/FileOrderList.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { errorMessage, readBytes } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import { savePdf } from './pdfUtils.js';

	let files = $state<File[]>([]);
	let size = $state<'a4' | 'letter' | 'fit'>('a4');
	let margin = $state(24);
	let busy = $state(false);
	let error = $state('');
	let results = $state.raw<OutFile[]>([]);

	/** Decode lewat browser (EXIF orientasi ikut diterapkan), lalu encode ulang sebagai PNG/JPEG. */
	async function normalize(file: File) {
		const bitmap = await createImageBitmap(file);
		const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
		const ctx = canvas.getContext('2d')!;
		const jpeg = file.type === 'image/jpeg';
		if (jpeg) {
			ctx.fillStyle = '#fff';
			ctx.fillRect(0, 0, canvas.width, canvas.height);
		}
		ctx.drawImage(bitmap, 0, 0);
		bitmap.close();
		const blob = await canvas.convertToBlob({
			type: jpeg ? 'image/jpeg' : 'image/png',
			quality: 0.92
		});
		return { bytes: await readBytes(blob), jpeg };
	}

	async function build() {
		busy = true;
		error = '';
		results = [];
		try {
			const doc = await PDFDocument.create();
			for (const f of files) {
				let img;
				try {
					const pngDirect = f.type === 'image/png';
					const { bytes, jpeg } = pngDirect
						? { bytes: await readBytes(f), jpeg: false }
						: await normalize(f);
					img = jpeg ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
				} catch {
					throw new Error(`"${f.name}" tidak bisa dibaca sebagai gambar.`);
				}
				let [pw, ph]: [number, number] =
					size === 'fit'
						? (() => {
								const k = Math.min(1, 1200 / Math.max(img.width, img.height));
								return [Math.round(img.width * k), Math.round(img.height * k)] as [number, number];
							})()
						: [...(size === 'a4' ? PageSizes.A4 : PageSizes.Letter)];
				if (size !== 'fit' && img.width > img.height) [pw, ph] = [ph, pw]; // lanskap untuk gambar lebar
				const m = size === 'fit' ? 0 : margin;
				const scale = Math.min(
					(pw - 2 * m) / img.width,
					(ph - 2 * m) / img.height,
					size === 'fit' ? 1 : Infinity
				);
				const w = img.width * scale;
				const h = img.height * scale;
				const page = doc.addPage([pw, ph]);
				page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
			}
			results = [{ name: 'gambar.pdf', blob: await savePdf(doc) }];
		} catch (e) {
			error = errorMessage(e);
		} finally {
			busy = false;
		}
	}
</script>

<DropZone
	accept="image/*"
	label="Pilih gambar"
	onfiles={(f: File[]) => files.push(...f.filter((x) => x.type.startsWith('image/')))}
/>
<FileOrderList bind:files sortable disabled={busy} />

<div class="fields">
	<label class="field">
		Ukuran halaman
		<select bind:value={size}>
			<option value="a4">A4</option>
			<option value="letter">Letter</option>
			<option value="fit">Sesuai ukuran gambar</option>
		</select>
	</label>
	{#if size !== 'fit'}
		<label class="field">
			Margin: {margin} pt
			<input type="range" min="0" max="72" step="4" bind:value={margin} />
		</label>
	{/if}
</div>

<div class="actions">
	<button class="btn primary" onclick={build} disabled={busy || !files.length}>
		{busy ? 'Membuat PDF…' : `Buat PDF dari ${files.length || ''} gambar`}
	</button>
</div>
{#if error}<p class="err" role="alert">{error}</p>{/if}
<ResultList files={results} />
