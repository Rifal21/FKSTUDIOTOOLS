<script lang="ts">
	import DropZone from '#lib/components/DropZone.svelte';
	import FileList from '#lib/components/FileList.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { describeErrors, runBatch } from '#lib/utils/batch.js';
	import { errorMessage, formatBytes } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import {
		canvasToBlob,
		drawPlan,
		loadBitmap,
		outName,
		release,
		sameType,
		TYPE_LABEL,
		type ImageType
	} from './canvas.js';
	import { planResize, searchQuality } from './geometry.js';

	let files = $state.raw<File[]>([]);
	let mode = $state<'quality' | 'target'>('quality');
	let quality = $state(75);
	let targetKb = $state(200);
	let maxWidth = $state(0);
	let format = $state<'same' | ImageType>('same');
	let busy = $state(false);
	let progress = $state('');
	let error = $state('');
	let summary = $state('');
	let results = $state.raw<OutFile[]>([]);

	const hasPng = $derived(format === 'same' && files.some((f) => sameType(f) === 'image/png'));
	const pngTarget = $derived(mode === 'target' && format === 'image/png');

	function add(list: File[]) {
		const images = list.filter((f) => f.type.startsWith('image/'));
		if (!images.length) {
			error = 'Pilih file gambar (JPG, PNG, WebP, dan sejenisnya).';
			return;
		}
		error = '';
		files = [...files, ...images];
		results = [];
		summary = '';
	}

	async function run() {
		busy = true;
		error = summary = '';
		results = [];
		let before = 0;
		let after = 0;
		try {
			const { outs, errors } = await runBatch(
				files,
				async (file) => {
					const bitmap = await loadBitmap(file);
					try {
						const type = format === 'same' ? sameType(file) : format;
						const plan = planResize(
							{ width: bitmap.width, height: bitmap.height },
							{
								mode: 'width',
								width: maxWidth || bitmap.width,
								height: 0,
								percent: 100,
								fit: 'contain',
								noUpscale: true
							}
						);
						const canvas = drawPlan(bitmap, plan, type);
						let blob: Blob;
						let note = '';
						if (mode === 'target' && type !== 'image/png') {
							const found = await searchQuality(
								async (q) => (await canvasToBlob(canvas, type, q)).size,
								targetKb * 1024
							);
							blob = await canvasToBlob(canvas, type, found.quality);
							if (!found.reached) note = `Target ${targetKb} KB tidak tercapai, ini hasil terkecil`;
						} else {
							blob = await canvasToBlob(canvas, type, quality / 100);
						}
						release(canvas);
						before += file.size;
						after += blob.size;
						const saved = Math.round((1 - blob.size / file.size) * 100);
						const change =
							blob.size < file.size
								? `turun ${saved}% dari ${formatBytes(file.size)}`
								: `tidak lebih kecil dari asal (${formatBytes(file.size)})`;
						return {
							name: outName(file.name, '-kecil', type),
							blob,
							note: [change, note].filter(Boolean).join('. ')
						};
					} finally {
						bitmap.close();
					}
				},
				(done, total) => (progress = `${done} dari ${total}`)
			);
			results = outs;
			if (outs.length) {
				summary =
					after < before
						? `Total ${formatBytes(before)} menjadi ${formatBytes(after)}, hemat ${Math.round((1 - after / before) * 100)}%.`
						: 'Ukuran total tidak berkurang. Coba kualitas lebih rendah, perkecil lebar, atau pilih WebP.';
			}
			if (errors.length) error = describeErrors(errors);
		} catch (e) {
			error = errorMessage(e);
		} finally {
			busy = false;
			progress = '';
		}
	}
</script>

<DropZone accept="image/*" label="Pilih gambar" onfiles={add} />
<FileList
	{files}
	disabled={busy}
	onremove={(i: number) => {
		files = files.filter((_, k) => k !== i);
		results = [];
	}}
	onclear={() => {
		files = [];
		results = [];
		summary = '';
	}}
/>

{#if files.length}
	<div class="seg" role="group" aria-label="Cara mengompres">
		<button type="button" aria-pressed={mode === 'quality'} onclick={() => (mode = 'quality')}>
			Atur kualitas
		</button>
		<button type="button" aria-pressed={mode === 'target'} onclick={() => (mode = 'target')}>
			Target ukuran
		</button>
	</div>

	<div class="fields">
		{#if mode === 'quality'}
			<label class="field">
				Kualitas: {quality}%
				<input type="range" min="10" max="95" bind:value={quality} disabled={busy} />
				<small>Di bawah 60% mulai terlihat kotak-kotak. 70 sampai 80% aman untuk foto.</small>
			</label>
		{:else}
			<label class="field">
				Ukuran maksimal per gambar (KB)
				<input type="number" min="10" max="20000" bind:value={targetKb} disabled={busy} />
				<small>Kualitas dicari otomatis agar hasilnya muat di ukuran ini.</small>
			</label>
		{/if}
		<label class="field">
			Format hasil
			<select bind:value={format} disabled={busy}>
				<option value="same">Sama seperti asal</option>
				<option value="image/webp">{TYPE_LABEL['image/webp']} (paling kecil)</option>
				<option value="image/jpeg">{TYPE_LABEL['image/jpeg']}</option>
				<option value="image/png">{TYPE_LABEL['image/png']}</option>
			</select>
		</label>
		<label class="field">
			Lebar maksimum (piksel)
			<input
				type="number"
				min="0"
				max="16384"
				placeholder="0 = ukuran asli"
				bind:value={maxWidth}
				disabled={busy}
			/>
			<small>Memperkecil dimensi menghemat ukuran paling banyak. Tidak pernah memperbesar.</small>
		</label>
	</div>

	{#if hasPng || pngTarget}
		<p class="muted note">
			PNG tidak punya pengaturan kualitas, jadi ukurannya hampir tidak turun. Pilih WebP atau JPG di
			atas untuk hasil jauh lebih kecil, atau perkecil lebar gambarnya.
		</p>
	{/if}

	<div class="actions">
		<button class="btn primary" onclick={run} disabled={busy}>
			{busy ? `Mengompres ${progress}…` : `Kompres ${files.length} gambar`}
		</button>
	</div>
{/if}

{#if error}<p class="err" role="alert" style="white-space: pre-line">{error}</p>{/if}
{#if summary}<p role="status"><strong>{summary}</strong></p>{/if}
<ResultList files={results} zipName="gambar-dikompres.zip" />

<style>
	.note {
		max-width: 62ch;
	}
</style>
