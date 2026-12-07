<script lang="ts">
	import DropZone from '#lib/components/DropZone.svelte';
	import FileList from '#lib/components/FileList.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { describeErrors, runBatch } from '#lib/utils/batch.js';
	import { errorMessage } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import {
		canvasToBlob,
		drawPlan,
		isLossy,
		loadBitmap,
		outName,
		release,
		sameType,
		TYPE_LABEL,
		type ImageType
	} from './canvas.js';
	import { planResize, type BoxFit, type ResizeMode } from './geometry.js';

	const MODES: [ResizeMode, string][] = [
		['width', 'Lebar'],
		['height', 'Tinggi'],
		['percent', 'Persen'],
		['box', 'Kotak']
	];
	const PRESETS: [number, string][] = [
		[320, 'Kecil 320'],
		[1080, 'Media sosial 1080'],
		[1280, 'HD 1280'],
		[1920, 'Full HD 1920'],
		[3840, '4K 3840']
	];

	let files = $state.raw<File[]>([]);
	let mode = $state<ResizeMode>('width');
	let width = $state(1280);
	let height = $state(720);
	let percent = $state(50);
	let fit = $state<BoxFit>('contain');
	let noUpscale = $state(false);
	let format = $state<'same' | ImageType>('same');
	let quality = $state(90);
	let busy = $state(false);
	let progress = $state('');
	let error = $state('');
	let results = $state.raw<OutFile[]>([]);

	const showQuality = $derived(
		format === 'same' ? files.some((f) => sameType(f) !== 'image/png') : isLossy(format)
	);

	function add(list: File[]) {
		const images = list.filter((f) => f.type.startsWith('image/'));
		if (!images.length) {
			error = 'Pilih file gambar (JPG, PNG, WebP, GIF, dan sejenisnya).';
			return;
		}
		error = '';
		files = [...files, ...images];
		results = [];
	}

	async function run() {
		busy = true;
		error = '';
		results = [];
		try {
			const { outs, errors } = await runBatch(
				files,
				async (file) => {
					const bitmap = await loadBitmap(file);
					try {
						const type = format === 'same' ? sameType(file) : format;
						const plan = planResize(
							{ width: bitmap.width, height: bitmap.height },
							{ mode, width, height, percent, fit, noUpscale }
						);
						const canvas = drawPlan(bitmap, plan, type);
						const blob = await canvasToBlob(canvas, type, quality / 100);
						release(canvas);
						const before = `${bitmap.width} x ${bitmap.height}`;
						return {
							name: outName(file.name, `-${plan.out.width}x${plan.out.height}`, type),
							blob,
							note: `${before} menjadi ${plan.out.width} x ${plan.out.height} piksel`
						};
					} finally {
						bitmap.close();
					}
				},
				(done, total) => (progress = `${done} dari ${total}`)
			);
			results = outs;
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
	}}
/>

{#if files.length}
	<fieldset class="mode" disabled={busy}>
		<legend class="visually-hidden">Cara menentukan ukuran</legend>
		<div class="seg" role="group" aria-label="Cara menentukan ukuran">
			{#each MODES as [id, label] (id)}
				<button type="button" aria-pressed={mode === id} onclick={() => (mode = id)}>
					{label}
				</button>
			{/each}
		</div>
	</fieldset>

	<div class="fields">
		{#if mode === 'width' || mode === 'box'}
			<label class="field">
				Lebar (piksel)
				<input type="number" min="1" max="16384" bind:value={width} disabled={busy} />
				{#if mode === 'width'}<small>Tinggi menyesuaikan, rasio gambar terjaga.</small>{/if}
			</label>
		{/if}
		{#if mode === 'height' || mode === 'box'}
			<label class="field">
				Tinggi (piksel)
				<input type="number" min="1" max="16384" bind:value={height} disabled={busy} />
				{#if mode === 'height'}<small>Lebar menyesuaikan, rasio gambar terjaga.</small>{/if}
			</label>
		{/if}
		{#if mode === 'percent'}
			<label class="field">
				Persen dari ukuran asli: {percent}%
				<input type="range" min="5" max="400" step="5" bind:value={percent} disabled={busy} />
			</label>
		{/if}
		{#if mode === 'box'}
			<label class="field">
				Cara mengisi kotak
				<select bind:value={fit} disabled={busy}>
					<option value="contain">Muat di dalam, tanpa memotong</option>
					<option value="cover">Isi penuh, bagian tepi dipotong</option>
					<option value="stretch">Regangkan, rasio berubah</option>
				</select>
			</label>
		{/if}
		<label class="field">
			Format hasil
			<select bind:value={format} disabled={busy}>
				<option value="same">Sama seperti asal</option>
				{#each ['image/jpeg', 'image/png', 'image/webp'] as t (t)}
					<option value={t}>{TYPE_LABEL[t as ImageType]}</option>
				{/each}
			</select>
		</label>
		{#if showQuality}
			<label class="field">
				Kualitas: {quality}%
				<input type="range" min="30" max="100" bind:value={quality} disabled={busy} />
			</label>
		{/if}
		<label class="field check">
			<input type="checkbox" bind:checked={noUpscale} disabled={busy} />
			Jangan perbesar gambar yang sudah lebih kecil
		</label>
	</div>

	{#if mode === 'width'}
		<div class="presets" role="group" aria-label="Lebar yang umum dipakai">
			{#each PRESETS as [w, label] (w)}
				<button
					type="button"
					class="btn sm"
					aria-pressed={width === w}
					disabled={busy}
					onclick={() => (width = w)}
				>
					{label}
				</button>
			{/each}
		</div>
	{/if}

	<div class="actions">
		<button class="btn primary" onclick={run} disabled={busy}>
			{busy ? `Memproses ${progress}…` : `Ubah ukuran ${files.length} gambar`}
		</button>
	</div>
{/if}

{#if error}<p class="err" role="alert" style="white-space: pre-line">{error}</p>{/if}
<ResultList files={results} zipName="gambar-diubah-ukurannya.zip" />

<style>
	.mode {
		margin: 0 0 0.5rem;
	}
	.presets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 0.5rem;
	}
	.presets .btn[aria-pressed='true'] {
		background: var(--azure);
		color: var(--on-azure);
		border-color: var(--azure);
	}
</style>
