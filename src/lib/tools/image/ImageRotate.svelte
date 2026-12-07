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
		fitSide,
		loadBitmap,
		newCanvas,
		outName,
		release,
		sameType
	} from './canvas.js';
	import {
		isChanged,
		NO_CHANGE,
		orientationMatrix,
		orientedSize,
		turn,
		type Orientation
	} from './geometry.js';

	let files = $state.raw<File[]>([]);
	let orient = $state<Orientation>({ ...NO_CHANGE });
	let busy = $state(false);
	let progress = $state('');
	let error = $state('');
	let results = $state.raw<OutFile[]>([]);

	let preview = $state<HTMLCanvasElement>();
	let previewBitmap: ImageBitmap | null = null;
	let loaded = $state(0);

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
		const src = { width: previewBitmap.width, height: previewBitmap.height };
		const out = fitSide(orientedSize(src, orient), 420);
		const k = out.width / orientedSize(src, orient).width;
		preview.width = out.width;
		preview.height = out.height;
		const ctx = context2d(preview);
		const [a, b, c, d, e, f] = orientationMatrix(src, orient);
		ctx.setTransform(k * a, k * b, k * c, k * d, k * e, k * f);
		ctx.drawImage(previewBitmap, 0, 0);
	}

	$effect(() => {
		void loaded;
		void orient;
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

	function removeAt(i: number) {
		files = files.filter((_, k) => k !== i);
		results = [];
		if (i === 0 && files.length) void loadPreview(files[0]);
		if (!files.length) clear();
	}

	function clear() {
		files = [];
		results = [];
		previewBitmap?.close();
		previewBitmap = null;
		orient = { ...NO_CHANGE };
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
						const src = { width: bmp.width, height: bmp.height };
						const canvas = newCanvas(orientedSize(src, orient));
						const ctx = context2d(canvas);
						const type = sameType(file);
						if (type === 'image/jpeg') {
							ctx.fillStyle = '#fff';
							ctx.fillRect(0, 0, canvas.width, canvas.height);
						}
						ctx.setTransform(...orientationMatrix(src, orient));
						ctx.drawImage(bmp, 0, 0);
						const blob = await canvasToBlob(canvas, type, 0.92);
						release(canvas);
						return { name: outName(file.name, '-putar', type), blob };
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

	const actions: [string, () => void][] = [
		['Putar kiri 90', () => (orient = turn(orient, 3))],
		['Putar kanan 90', () => (orient = turn(orient, 1))],
		['Putar 180', () => (orient = turn(orient, 2))],
		['Balik mendatar', () => (orient = { ...orient, flipH: !orient.flipH })],
		['Balik tegak', () => (orient = { ...orient, flipV: !orient.flipV })]
	];
</script>

<DropZone accept="image/*" label="Pilih gambar" onfiles={add} />
<FileList {files} disabled={busy} onremove={removeAt} onclear={clear} />

{#if files.length}
	<div class="tools" role="group" aria-label="Putar dan balik">
		{#each actions as [label, act] (label)}
			<button class="btn" type="button" onclick={act} disabled={busy}>{label}</button>
		{/each}
		<button
			class="btn"
			type="button"
			onclick={() => (orient = { ...NO_CHANGE })}
			disabled={busy || !isChanged(orient)}
		>
			Atur ulang
		</button>
	</div>

	<figure class="pv">
		<canvas bind:this={preview} aria-label="Pratinjau {files[0].name} setelah diputar"></canvas>
		<figcaption class="muted">
			Pratinjau gambar pertama. Perubahan yang sama berlaku untuk semua {files.length} gambar.
		</figcaption>
	</figure>

	<div class="actions">
		<button class="btn primary" onclick={run} disabled={busy || !isChanged(orient)}>
			{busy ? `Memproses ${progress}…` : `Terapkan ke ${files.length} gambar`}
		</button>
		{#if !isChanged(orient)}<small class="muted">Pilih putar atau balik dulu.</small>{/if}
	</div>
{/if}

{#if error}<p class="err" role="alert" style="white-space: pre-line">{error}</p>{/if}
<ResultList files={results} zipName="gambar-diputar.zip" />

<style>
	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0.5rem 0 1rem;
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
		background: repeating-conic-gradient(var(--surface-2) 0 25%, var(--surface) 0 50%) 0 0 / 16px
			16px;
	}
	figcaption {
		margin: 0;
		font-size: 0.9rem;
		text-align: center;
	}
</style>
