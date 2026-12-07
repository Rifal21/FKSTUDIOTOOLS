<script lang="ts">
	import { onDestroy } from 'svelte';
	import DropZone from '#lib/components/DropZone.svelte';
	import FileList from '#lib/components/FileList.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { describeErrors, runBatch } from '#lib/utils/batch.js';
	import { errorMessage } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import {
		canvasToBlob,
		context2d,
		drawPlan,
		fitSide,
		isLossy,
		loadBitmap,
		outName,
		release,
		sameType
	} from './canvas.js';
	import { ANCHORS, type Anchor } from './geometry.js';
	import { drawWatermark, type WatermarkOptions } from './watermark.js';

	let files = $state.raw<File[]>([]);
	let text = $state('');
	let sizePct = $state(5);
	let color = $state('#ffffff');
	let opacity = $state(55);
	let anchor = $state<Anchor>('br');
	let marginPct = $state(2);
	let tile = $state(false);
	let outline = $state(true);
	let busy = $state(false);
	let progress = $state('');
	let error = $state('');
	let results = $state.raw<OutFile[]>([]);

	let preview = $state<HTMLCanvasElement>();
	let previewBitmap: ImageBitmap | null = null;
	let loaded = $state(0);

	const opts = $derived<WatermarkOptions>({
		text,
		sizePct,
		color,
		opacity: opacity / 100,
		anchor,
		marginPct,
		tile,
		outline
	});

	async function loadPreview(f: File) {
		previewBitmap?.close();
		previewBitmap = null;
		try {
			previewBitmap = await loadBitmap(f);
			loaded++;
		} catch (e) {
			error = errorMessage(e);
		}
	}

	function paint() {
		if (!preview || !previewBitmap) return;
		const size = fitSide({ width: previewBitmap.width, height: previewBitmap.height }, 640);
		preview.width = size.width;
		preview.height = size.height;
		const ctx = context2d(preview);
		ctx.drawImage(previewBitmap, 0, 0, size.width, size.height);
		drawWatermark(ctx, size, opts);
	}

	$effect(() => {
		void loaded;
		void opts;
		paint();
	});

	function add(list: File[]) {
		const images = list.filter((f) => f.type.startsWith('image/'));
		if (!images.length) {
			error = 'Pilih file gambar.';
			return;
		}
		error = '';
		const first = !files.length;
		files = [...files, ...images];
		results = [];
		if (first) void loadPreview(images[0]);
	}

	function clear() {
		files = [];
		results = [];
		previewBitmap?.close();
		previewBitmap = null;
	}

	function removeAt(i: number) {
		files = files.filter((_, k) => k !== i);
		results = [];
		if (!files.length) clear();
		else if (i === 0) void loadPreview(files[0]);
	}

	async function run() {
		busy = true;
		error = '';
		results = [];
		try {
			const { outs, errors } = await runBatch(
				files,
				async (file) => {
					const bmp = await loadBitmap(file);
					try {
						const type = sameType(file);
						const size = { width: bmp.width, height: bmp.height };
						const canvas = drawPlan(bmp, { out: size, src: { x: 0, y: 0, ...size } }, type);
						drawWatermark(context2d(canvas), size, opts);
						const blob = await canvasToBlob(canvas, type, 0.92);
						release(canvas);
						return { name: outName(file.name, '-watermark', type), blob };
					} finally {
						bmp.close();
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

	onDestroy(() => previewBitmap?.close());
</script>

<DropZone accept="image/*" label="Pilih gambar" onfiles={add} />
<FileList {files} disabled={busy} onremove={removeAt} onclear={clear} />

{#if files.length}
	<div class="fields">
		<label class="field wide">
			Teks watermark
			<input
				type="text"
				bind:value={text}
				placeholder="Contoh: nama kamu atau nama toko"
				maxlength="80"
				disabled={busy}
			/>
		</label>
		<label class="field">
			Ukuran huruf: {sizePct}% dari lebar gambar
			<input type="range" min="1" max="20" bind:value={sizePct} disabled={busy} />
		</label>
		<label class="field">
			Kepekatan: {opacity}%
			<input type="range" min="10" max="100" step="5" bind:value={opacity} disabled={busy} />
		</label>
		<label class="field">
			Warna huruf
			<input type="color" bind:value={color} disabled={busy} aria-label="Warna huruf" />
		</label>
		<label class="field check">
			<input type="checkbox" bind:checked={outline} disabled={busy} />
			Beri garis tepi agar terbaca di latar terang maupun gelap
		</label>
		<label class="field check">
			<input type="checkbox" bind:checked={tile} disabled={busy} />
			Ulangi menyeluruh secara diagonal
		</label>
	</div>

	{#if !tile}
		<fieldset class="pos" disabled={busy}>
			<legend>Posisi</legend>
			<div class="grid" role="radiogroup" aria-label="Posisi watermark">
				{#each ANCHORS as a (a.id)}
					<button
						type="button"
						role="radio"
						aria-checked={anchor === a.id}
						aria-label={a.label}
						title={a.label}
						onclick={() => (anchor = a.id)}
					></button>
				{/each}
			</div>
			<label class="field margin">
				Jarak dari tepi: {marginPct}%
				<input type="range" min="0" max="10" bind:value={marginPct} />
			</label>
		</fieldset>
	{/if}

	<figure class="pv">
		<canvas bind:this={preview} aria-label="Pratinjau watermark pada {files[0].name}"></canvas>
		<figcaption class="muted">
			{text.trim() ? 'Pratinjau gambar pertama.' : 'Ketik teks watermark untuk melihat pratinjau.'}
		</figcaption>
	</figure>

	<div class="actions">
		<button class="btn primary" onclick={run} disabled={busy || !text.trim()}>
			{busy ? `Memproses ${progress}…` : `Beri watermark ke ${files.length} gambar`}
		</button>
	</div>
	{#if isLossy(sameType(files[0]))}
		<p class="muted">JPG dan WebP disimpan ulang dengan kualitas 92%.</p>
	{/if}
{/if}

{#if error}<p class="err" role="alert" style="white-space: pre-line">{error}</p>{/if}
<ResultList files={results} zipName="gambar-watermark.zip" />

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
	.pos {
		display: flex;
		align-items: flex-end;
		flex-wrap: wrap;
		gap: 1.5rem;
		margin-bottom: 1rem;
	}
	legend {
		padding: 0;
		margin-bottom: 0.4rem;
		font-weight: 700;
		font-size: 0.9rem;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(3, 44px);
		gap: 6px;
		padding: 6px;
		background: var(--field);
		border: 1.5px solid var(--border-strong);
		border-radius: var(--r-btn);
	}
	.grid button {
		width: 44px;
		height: 44px;
		border: 1.5px solid var(--border-strong);
		border-radius: 8px;
		background: var(--surface);
		cursor: pointer;
		transition:
			background-color 0.15s,
			transform 0.2s var(--spring);
	}
	.grid button:hover {
		background: var(--surface-2);
	}
	.grid button[aria-checked='true'] {
		background: var(--azure);
		border-color: var(--azure);
		transform: scale(1.05);
	}
	.margin {
		min-width: 220px;
	}
	.pv {
		margin: 0 0 1rem;
		padding: 0.75rem;
		display: grid;
		justify-items: center;
		gap: 0.5rem;
		background: var(--field);
		border: 1px solid var(--border);
		border-radius: var(--r-panel);
	}
	canvas {
		max-width: 100%;
		height: auto;
		border-radius: 8px;
	}
	figcaption {
		margin: 0;
		font-size: 0.9rem;
	}
</style>
