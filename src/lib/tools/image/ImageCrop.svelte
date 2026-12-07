<script lang="ts">
	import { onDestroy } from 'svelte';
	import DropZone from '#lib/components/DropZone.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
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
	import {
		clampRect,
		moveRect,
		printPixels,
		RATIO_PRESETS,
		rectForRatio,
		resizeRect,
		MAX_SIDE,
		type Handle,
		type Rect
	} from './geometry.js';

	let file = $state<File | null>(null);
	let url = $state('');
	let nat = $state({ width: 0, height: 0 });
	let shownWidth = $state(0);
	let rect = $state<Rect>({ x: 0, y: 0, width: 0, height: 0 });
	let presetId = $state('free');
	let format = $state<'same' | ImageType>('same');
	let quality = $state(92);
	let outWidth = $state(0);
	let busy = $state(false);
	let error = $state('');
	let results = $state.raw<OutFile[]>([]);

	const preset = $derived(RATIO_PRESETS.find((p) => p.id === presetId)!);
	const ratio = $derived(preset.ratio);
	const type = $derived<ImageType>(
		format === 'same' ? (file ? sameType(file) : 'image/png') : format
	);
	const scale = $derived(shownWidth ? nat.width / shownWidth : 1);
	const pct = (v: number, of: number) => (of ? `${(v / of) * 100}%` : '0%');
	const print = $derived(preset.cm ? printPixels(preset.cm) : null);
	const outSize = $derived(
		outWidth > 0 && rect.width
			? {
					width: Math.round(outWidth),
					height: Math.max(1, Math.round((outWidth * rect.height) / rect.width))
				}
			: { width: rect.width, height: rect.height }
	);

	function reset() {
		if (url) URL.revokeObjectURL(url);
		url = '';
		results = [];
		error = '';
		outWidth = 0;
	}

	async function pick(files: File[]) {
		const f = files.find((x) => x.type.startsWith('image/'));
		if (!f) {
			error = 'Pilih file gambar.';
			return;
		}
		reset();
		try {
			const bmp = await loadBitmap(f);
			nat = { width: bmp.width, height: bmp.height };
			bmp.close();
		} catch (e) {
			error = errorMessage(e);
			return;
		}
		file = f;
		url = URL.createObjectURL(f);
		presetId = 'free';
		// Mulai dengan area yang sedikit lebih kecil supaya batasnya terlihat jelas.
		rect = clampRect(
			{ x: nat.width * 0.1, y: nat.height * 0.1, width: nat.width * 0.8, height: nat.height * 0.8 },
			nat
		);
	}

	function choosePreset(id: string) {
		presetId = id;
		const p = RATIO_PRESETS.find((x) => x.id === id)!;
		if (p.ratio) rect = rectForRatio(nat, p.ratio);
		outWidth = 0;
	}

	// ---- Menyeret
	type Drag = { kind: 'move' | Handle; x: number; y: number; start: Rect };
	let drag: Drag | null = null;

	function down(e: PointerEvent, kind: Drag['kind']) {
		e.preventDefault();
		e.stopPropagation();
		(e.currentTarget as Element).setPointerCapture(e.pointerId);
		drag = { kind, x: e.clientX, y: e.clientY, start: { ...rect } };
	}
	function move(e: PointerEvent) {
		if (!drag) return;
		const dx = (e.clientX - drag.x) * scale;
		const dy = (e.clientY - drag.y) * scale;
		rect =
			drag.kind === 'move'
				? moveRect(drag.start, dx, dy, nat)
				: resizeRect(drag.start, drag.kind, dx, dy, nat, ratio);
	}
	const up = () => (drag = null);

	function keys(e: KeyboardEvent) {
		const step = Math.max(1, Math.round(nat.width * 0.005)) * (e.shiftKey ? 5 : 1);
		const d: Record<string, [number, number]> = {
			ArrowLeft: [-step, 0],
			ArrowRight: [step, 0],
			ArrowUp: [0, -step],
			ArrowDown: [0, step]
		};
		const m = d[e.key];
		if (!m) return;
		e.preventDefault();
		rect = moveRect(rect, m[0], m[1], nat);
	}

	// ---- Isian angka (cara lain selain menyeret)
	function setField(field: keyof Rect, raw: string) {
		const v = Math.round(Number(raw));
		if (!Number.isFinite(v)) return;
		const next = { ...rect, [field]: v };
		if (ratio && field === 'width') next.height = Math.round(v / ratio);
		if (ratio && field === 'height') next.width = Math.round(v * ratio);
		rect = clampRect(next, nat, 1);
	}

	async function run() {
		if (!file) return;
		busy = true;
		error = '';
		results = [];
		try {
			if (outSize.width > MAX_SIDE || outSize.height > MAX_SIDE) {
				throw new Error('Ukuran hasil terlalu besar untuk browser. Kecilkan lebar hasil.');
			}
			const bmp = await loadBitmap(file);
			try {
				const canvas = drawPlan(bmp, { out: outSize, src: rect }, type);
				const blob = await canvasToBlob(canvas, type, quality / 100);
				release(canvas);
				results = [
					{
						name: outName(file.name, '-potong', type),
						blob,
						note: `${outSize.width} x ${outSize.height} piksel`
					}
				];
			} finally {
				bmp.close();
			}
		} catch (e) {
			error = errorMessage(e);
		} finally {
			busy = false;
		}
	}

	onDestroy(reset);

	const corners: [Handle, string][] = [
		['nw', 'kiri atas'],
		['ne', 'kanan atas'],
		['se', 'kanan bawah'],
		['sw', 'kiri bawah']
	];
	const edges: [Handle, string][] = [
		['n', 'atas'],
		['e', 'kanan'],
		['s', 'bawah'],
		['w', 'kiri']
	];
	const fieldsList: [keyof Rect, string][] = [
		['x', 'Kiri'],
		['y', 'Atas'],
		['width', 'Lebar'],
		['height', 'Tinggi']
	];
</script>

<DropZone accept="image/*" multiple={false} label="Pilih gambar" onfiles={pick} />
{#if error && !file}<p class="err" role="alert">{error}</p>{/if}

{#if file && url}
	<p class="muted name">{file.name}, {nat.width} x {nat.height} piksel</p>

	<div class="fields">
		<label class="field">
			Rasio
			<select
				value={presetId}
				onchange={(e) => choosePreset(e.currentTarget.value)}
				disabled={busy}
			>
				{#each RATIO_PRESETS as p (p.id)}
					<option value={p.id}>{p.label}</option>
				{/each}
			</select>
		</label>
	</div>

	<div class="stage-wrap">
		<div class="stage" bind:clientWidth={shownWidth}>
			<img src={url} alt="Gambar yang akan dipotong" draggable="false" />
			{#if shownWidth}
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex -->
				<div
					class="box"
					role="group"
					tabindex="0"
					aria-label="Area potong. Geser dengan tombol panah, tahan Shift untuk loncat lebih jauh."
					style:left={pct(rect.x, nat.width)}
					style:top={pct(rect.y, nat.height)}
					style:width={pct(rect.width, nat.width)}
					style:height={pct(rect.height, nat.height)}
					onpointerdown={(e) => down(e, 'move')}
					onpointermove={move}
					onpointerup={up}
					onpointercancel={up}
					onkeydown={keys}
				>
					{#each corners as [h, label] (h)}
						<button
							type="button"
							tabindex="-1"
							class="h {h}"
							aria-label="Ubah ukuran dari sudut {label}"
							onpointerdown={(e) => down(e, h)}
							onpointermove={move}
							onpointerup={up}
							onpointercancel={up}
						></button>
					{/each}
					{#if !ratio}
						{#each edges as [h, label] (h)}
							<button
								type="button"
								tabindex="-1"
								class="h {h}"
								aria-label="Ubah ukuran dari sisi {label}"
								onpointerdown={(e) => down(e, h)}
								onpointermove={move}
								onpointerup={up}
								onpointercancel={up}
							></button>
						{/each}
					{/if}
				</div>
			{/if}
		</div>
	</div>

	<div class="fields nums">
		{#each fieldsList as [f, label] (f)}
			<label class="field">
				{label} (piksel)
				<input
					type="number"
					min="0"
					value={rect[f]}
					onchange={(e) => setField(f, e.currentTarget.value)}
					disabled={busy}
				/>
			</label>
		{/each}
	</div>

	<div class="fields">
		<label class="field">
			Format hasil
			<select bind:value={format} disabled={busy}>
				<option value="same">Sama seperti asal</option>
				{#each ['image/jpeg', 'image/png', 'image/webp'] as t (t)}
					<option value={t}>{TYPE_LABEL[t as ImageType]}</option>
				{/each}
			</select>
		</label>
		{#if isLossy(type)}
			<label class="field">
				Kualitas: {quality}%
				<input type="range" min="50" max="100" bind:value={quality} disabled={busy} />
			</label>
		{/if}
		<label class="field">
			Lebar hasil (piksel)
			<input
				type="number"
				min="0"
				max="16384"
				placeholder="0 = ukuran potongan"
				bind:value={outWidth}
				disabled={busy}
			/>
			<small>Hasil: {outSize.width} x {outSize.height} piksel</small>
		</label>
	</div>

	{#if print}
		<p class="muted">
			Untuk cetak {preset.cm![0]} x {preset.cm![1]} cm pada 300 dpi, hasilnya {print.width} x
			{print.height} piksel.
			<button class="btn sm" type="button" onclick={() => (outWidth = print.width)} disabled={busy}>
				Pakai ukuran cetak
			</button>
		</p>
	{/if}

	<div class="actions">
		<button class="btn primary" onclick={run} disabled={busy}>
			{busy ? 'Memotong…' : 'Potong gambar'}
		</button>
	</div>
	{#if error}<p class="err" role="alert">{error}</p>{/if}
{/if}

<ResultList files={results} />

<style>
	.name {
		margin: 0.75rem 0 0;
	}
	.stage-wrap {
		display: flex;
		justify-content: center;
		margin: 0.75rem 0 1rem;
		padding: 0.75rem;
		background: var(--field);
		border: 1px solid var(--border);
		border-radius: var(--r-panel);
	}
	.stage {
		position: relative;
		display: inline-block;
		max-width: 100%;
		line-height: 0;
		overflow: hidden;
		touch-action: none;
		user-select: none;
	}
	img {
		display: block;
		max-width: 100%;
		max-height: 60vh;
		width: auto;
		height: auto;
	}
	.box {
		position: absolute;
		cursor: move;
		/* Menggelapkan di luar area potong. */
		box-shadow: 0 0 0 9999px rgb(0 0 0 / 0.55);
		outline: 2px solid #fff;
		outline-offset: -1px;
		touch-action: none;
	}
	.box:focus-visible {
		outline: 3px solid var(--sun);
		outline-offset: 2px;
	}
	.h {
		position: absolute;
		width: 16px;
		height: 16px;
		padding: 0;
		border: 2px solid #0c2038;
		border-radius: 4px;
		background: #fff;
		touch-action: none;
	}
	/* Area sentuh 44px tanpa membesarkan gagangnya. */
	.h::after {
		content: '';
		position: absolute;
		inset: -14px;
	}
	.h.nw {
		left: -8px;
		top: -8px;
		cursor: nwse-resize;
	}
	.h.ne {
		right: -8px;
		top: -8px;
		cursor: nesw-resize;
	}
	.h.se {
		right: -8px;
		bottom: -8px;
		cursor: nwse-resize;
	}
	.h.sw {
		left: -8px;
		bottom: -8px;
		cursor: nesw-resize;
	}
	.h.n,
	.h.s {
		left: calc(50% - 8px);
		cursor: ns-resize;
	}
	.h.n {
		top: -8px;
	}
	.h.s {
		bottom: -8px;
	}
	.h.e,
	.h.w {
		top: calc(50% - 8px);
		cursor: ew-resize;
	}
	.h.e {
		right: -8px;
	}
	.h.w {
		left: -8px;
	}
	.nums {
		grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
	}
</style>
