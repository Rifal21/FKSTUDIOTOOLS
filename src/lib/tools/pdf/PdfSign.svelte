<script lang="ts">
	import { onDestroy } from 'svelte';
	import DropZone from '#lib/components/DropZone.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { baseName, errorMessage, readBytes } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import { loadPdf, loadPdfjs, savePdf } from './pdfUtils.js';
	import { fontCss, inkBounds, padBounds, SIGNATURE_FONTS, whiteToAlpha } from './signature.js';
	import { addSignature } from './stamp.js';

	type Tab = 'draw' | 'type' | 'upload';
	type Doc = Awaited<ReturnType<Awaited<ReturnType<typeof loadPdfjs>>['getDocument']>['promise']>;

	// ---- Berkas PDF dan pratinjau halaman
	let file = $state<File | null>(null);
	let total = $state(0);
	let pageNo = $state(1);
	let stageWidth = $state(0);
	let pageCanvas = $state<HTMLCanvasElement>();
	let pageRatio = $state(1.4);
	let doc: Doc | null = null;
	let task: { destroy: () => Promise<void> } | null = null;
	let renderTask: { cancel: () => void } | null = null;
	let loadingPage = $state(false);

	// ---- Tanda tangan
	let tab = $state<Tab>('draw');
	let pad = $state<HTMLCanvasElement>();
	let drawing = false;
	let hasInk = $state(false);
	let typed = $state('');
	let typedFont = $state('script');
	let typedCanvas = $state<HTMLCanvasElement>();
	let uploadCanvas = $state<HTMLCanvasElement>();
	let uploadBitmap: ImageBitmap | null = null;
	let uploadReady = $state(false);
	let transparent = $state(true);
	let sigUrl = $state('');
	let sigPng: Uint8Array | null = null;
	let sigAspect = $state(0.4);

	// ---- Penempatan
	let fx = $state(0.55);
	let fy = $state(0.78);
	let widthPct = $state(28);
	let applyTo = $state<'current' | 'all' | 'first' | 'last'>('current');

	let busy = $state(false);
	let error = $state('');
	let results = $state.raw<OutFile[]>([]);

	const wFrac = $derived(widthPct / 100);
	const hFrac = $derived(wFrac * sigAspect * (1 / pageRatio));
	const maxX = $derived(Math.max(0, 1 - wFrac));
	const maxY = $derived(Math.max(0, 1 - hFrac));

	const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

	// ===================== PDF =====================
	async function pick(files: File[]) {
		const f = files.find((x) => x.type === 'application/pdf' || /\.pdf$/i.test(x.name));
		if (!f) return;
		await closeDoc();
		results = [];
		error = '';
		total = 0;
		file = null;
		try {
			const pdfjs = await loadPdfjs();
			const loading = pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) });
			task = loading;
			doc = await loading.promise;
			total = doc.numPages;
			file = f;
			pageNo = 1;
			await showPage();
		} catch (e) {
			const msg = errorMessage(e);
			error = /password/i.test(msg)
				? `"${f.name}" dikunci dengan password, jadi tidak bisa diberi tanda tangan.`
				: `"${f.name}" bukan PDF yang valid atau rusak.`;
			await closeDoc();
		}
	}

	async function closeDoc() {
		renderTask?.cancel();
		renderTask = null;
		doc = null;
		await task?.destroy();
		task = null;
	}

	async function showPage() {
		if (!doc || !pageCanvas || !stageWidth) return;
		renderTask?.cancel();
		loadingPage = true;
		try {
			const page = await doc.getPage(pageNo);
			const base = page.getViewport({ scale: 1 });
			pageRatio = base.height / base.width;
			const dpr = Math.min(2, window.devicePixelRatio || 1);
			const viewport = page.getViewport({ scale: (stageWidth / base.width) * dpr });
			pageCanvas.width = Math.ceil(viewport.width);
			pageCanvas.height = Math.ceil(viewport.height);
			const r = page.render({ canvas: pageCanvas, viewport, background: '#ffffff' });
			renderTask = r;
			await r.promise;
		} catch (e) {
			// Render yang dibatalkan karena halaman berganti bukan galat.
			if (!/cancel/i.test(errorMessage(e))) error = errorMessage(e);
		} finally {
			loadingPage = false;
		}
	}

	$effect(() => {
		void pageNo;
		void stageWidth;
		void pageCanvas;
		if (file) void showPage();
	});

	// ===================== Tanda tangan =====================
	const INK = '#10243e';

	function padPoint(e: PointerEvent) {
		const r = pad!.getBoundingClientRect();
		return {
			x: ((e.clientX - r.left) / r.width) * pad!.width,
			y: ((e.clientY - r.top) / r.height) * pad!.height
		};
	}
	function padDown(e: PointerEvent) {
		if (!pad) return;
		e.preventDefault();
		pad.setPointerCapture(e.pointerId);
		drawing = true;
		const ctx = pad.getContext('2d')!;
		ctx.strokeStyle = INK;
		ctx.fillStyle = INK;
		ctx.lineWidth = 4;
		ctx.lineCap = ctx.lineJoin = 'round';
		const p = padPoint(e);
		ctx.beginPath();
		ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.moveTo(p.x, p.y);
		hasInk = true;
	}
	function padMove(e: PointerEvent) {
		if (!drawing || !pad) return;
		const p = padPoint(e);
		const ctx = pad.getContext('2d')!;
		ctx.lineTo(p.x, p.y);
		ctx.stroke();
	}
	const padUp = () => (drawing = false);
	function padClear() {
		pad?.getContext('2d')?.clearRect(0, 0, pad.width, pad.height);
		hasInk = false;
	}

	function drawTyped() {
		if (!typedCanvas) return;
		const ctx = typedCanvas.getContext('2d')!;
		ctx.clearRect(0, 0, typedCanvas.width, typedCanvas.height);
		const text = typed.trim();
		if (!text) return;
		ctx.fillStyle = INK;
		ctx.textBaseline = 'middle';
		let px = 96;
		ctx.font = fontCss(typedFont, px);
		const w = ctx.measureText(text).width;
		// Kecilkan huruf agar nama panjang tetap muat di dalam kanvas.
		px = Math.max(24, Math.floor(px * Math.min(1, (typedCanvas.width - 40) / w)));
		ctx.font = fontCss(typedFont, px);
		ctx.fillText(text, 20, typedCanvas.height / 2);
	}

	$effect(() => {
		void typed;
		void typedFont;
		void typedCanvas;
		drawTyped();
	});

	async function pickUpload(files: File[]) {
		const f = files.find((x) => x.type.startsWith('image/'));
		if (!f) return;
		uploadBitmap?.close();
		try {
			uploadBitmap = await createImageBitmap(f);
			uploadReady = true;
			drawUpload();
		} catch {
			error = 'Gambar tanda tangan tidak bisa dibaca.';
		}
	}
	function drawUpload() {
		if (!uploadCanvas || !uploadBitmap) return;
		const k = Math.min(1, 900 / uploadBitmap.width);
		uploadCanvas.width = Math.max(1, Math.round(uploadBitmap.width * k));
		uploadCanvas.height = Math.max(1, Math.round(uploadBitmap.height * k));
		const ctx = uploadCanvas.getContext('2d', { willReadFrequently: true })!;
		ctx.clearRect(0, 0, uploadCanvas.width, uploadCanvas.height);
		ctx.drawImage(uploadBitmap, 0, 0, uploadCanvas.width, uploadCanvas.height);
		if (transparent) {
			const img = ctx.getImageData(0, 0, uploadCanvas.width, uploadCanvas.height);
			whiteToAlpha(img.data);
			ctx.putImageData(img, 0, 0);
		}
	}
	$effect(() => {
		void transparent;
		void uploadCanvas;
		if (uploadReady) drawUpload();
	});

	const source = $derived(tab === 'draw' ? pad : tab === 'type' ? typedCanvas : uploadCanvas);
	const canUse = $derived(tab === 'draw' ? hasInk : tab === 'type' ? !!typed.trim() : uploadReady);

	async function useSignature() {
		const canvas = source;
		if (!canvas) return;
		error = '';
		const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
		const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
		const bounds = inkBounds(data.data, canvas.width, canvas.height);
		if (!bounds) {
			error = 'Tanda tangannya masih kosong.';
			return;
		}
		const b = padBounds(bounds, 6, canvas.width, canvas.height);
		const out = document.createElement('canvas');
		out.width = b.width;
		out.height = b.height;
		out.getContext('2d')!.drawImage(canvas, b.x, b.y, b.width, b.height, 0, 0, b.width, b.height);
		const blob = await new Promise<Blob | null>((r) => out.toBlob(r, 'image/png'));
		if (!blob) {
			error = 'Gagal menyiapkan tanda tangan.';
			return;
		}
		if (sigUrl) URL.revokeObjectURL(sigUrl);
		sigPng = await readBytes(blob);
		sigAspect = b.height / b.width;
		sigUrl = URL.createObjectURL(blob);
		results = [];
	}

	function resetSignature() {
		if (sigUrl) URL.revokeObjectURL(sigUrl);
		sigUrl = '';
		sigPng = null;
	}

	// ===================== Menggeser tanda tangan =====================
	let stage = $state<HTMLDivElement>();
	let drag: { x: number; y: number; fx: number; fy: number } | null = null;

	function sigDown(e: PointerEvent) {
		e.preventDefault();
		(e.currentTarget as Element).setPointerCapture(e.pointerId);
		drag = { x: e.clientX, y: e.clientY, fx, fy };
	}
	function sigMove(e: PointerEvent) {
		if (!drag || !stage) return;
		const r = stage.getBoundingClientRect();
		fx = clamp(drag.fx + (e.clientX - drag.x) / r.width, 0, maxX);
		fy = clamp(drag.fy + (e.clientY - drag.y) / r.height, 0, maxY);
	}
	const sigUp = () => (drag = null);
	function sigKeys(e: KeyboardEvent) {
		const step = e.shiftKey ? 0.05 : 0.01;
		const d: Record<string, [number, number]> = {
			ArrowLeft: [-step, 0],
			ArrowRight: [step, 0],
			ArrowUp: [0, -step],
			ArrowDown: [0, step]
		};
		const m = d[e.key];
		if (!m) return;
		e.preventDefault();
		fx = clamp(fx + m[0], 0, maxX);
		fy = clamp(fy + m[1], 0, maxY);
	}

	// ===================== Simpan =====================
	function targetPages(): number[] {
		if (applyTo === 'all') return Array.from({ length: total }, (_, i) => i + 1);
		if (applyTo === 'first') return [1];
		if (applyTo === 'last') return [total];
		return [pageNo];
	}

	async function save() {
		if (!file || !sigPng) return;
		busy = true;
		error = '';
		results = [];
		try {
			const out = await loadPdf(file);
			const pages = targetPages();
			await addSignature(out, {
				png: sigPng,
				aspect: sigAspect,
				fx: clamp(fx, 0, maxX),
				fy: clamp(fy, 0, maxY),
				widthFraction: wFrac,
				pages
			});
			results = [
				{
					name: `${baseName(file.name, 'dokumen')}-ttd.pdf`,
					blob: await savePdf(out),
					note: `Tanda tangan ditempel di ${pages.length} halaman`
				}
			];
		} catch (e) {
			error = errorMessage(e);
		} finally {
			busy = false;
		}
	}

	onDestroy(() => {
		void closeDoc();
		resetSignature();
		uploadBitmap?.close();
	});

	const tabs: [Tab, string][] = [
		['draw', 'Gambar'],
		['type', 'Ketik nama'],
		['upload', 'Unggah foto']
	];
</script>

<DropZone accept="application/pdf,.pdf" multiple={false} label="Pilih file PDF" onfiles={pick} />
{#if file && total}<p class="muted">{file.name}, {total} halaman</p>{/if}
{#if error && !file}<p class="err" role="alert">{error}</p>{/if}

{#if file && total}
	<section class="step" aria-labelledby="s1">
		<h2 id="s1">1. Buat tanda tangan</h2>
		<div class="seg" role="group" aria-label="Cara membuat tanda tangan">
			{#each tabs as [id, label] (id)}
				<button type="button" aria-pressed={tab === id} onclick={() => (tab = id)}>{label}</button>
			{/each}
		</div>

		{#if tab === 'draw'}
			<p class="muted hint">Coretkan tanda tanganmu di kotak, dengan jari, stylus, atau mouse.</p>
			<canvas
				bind:this={pad}
				class="pad"
				width="720"
				height="260"
				aria-label="Kotak untuk menggambar tanda tangan"
				onpointerdown={padDown}
				onpointermove={padMove}
				onpointerup={padUp}
				onpointercancel={padUp}
			></canvas>
			<div class="actions">
				<button class="btn" type="button" onclick={padClear} disabled={!hasInk}>
					Hapus coretan
				</button>
			</div>
		{:else if tab === 'type'}
			<div class="fields">
				<label class="field">
					Nama
					<input type="text" bind:value={typed} maxlength="40" placeholder="Nama lengkap" />
				</label>
				<label class="field">
					Gaya huruf
					<select bind:value={typedFont}>
						{#each SIGNATURE_FONTS as f (f.id)}
							<option value={f.id}>{f.label}</option>
						{/each}
					</select>
				</label>
			</div>
			<canvas
				bind:this={typedCanvas}
				class="pad"
				width="720"
				height="200"
				aria-label="Pratinjau tanda tangan ketikan"
			></canvas>
		{:else}
			<div class="up">
				<DropZone
					accept="image/*"
					multiple={false}
					label="Pilih foto tanda tangan"
					onfiles={pickUpload}
				/>
			</div>
			{#if uploadReady}
				<label class="field check">
					<input type="checkbox" bind:checked={transparent} />
					Jadikan latar putih transparan
				</label>
				<canvas bind:this={uploadCanvas} class="pad up-pv" aria-label="Pratinjau foto tanda tangan"
				></canvas>
			{/if}
		{/if}

		<div class="actions">
			<button class="btn primary" type="button" onclick={useSignature} disabled={!canUse}>
				{sigUrl ? 'Perbarui tanda tangan' : 'Pakai tanda tangan ini'}
			</button>
		</div>
	</section>

	{#if sigUrl}
		<section class="step" aria-labelledby="s2">
			<h2 id="s2">2. Tempatkan di halaman</h2>
			<div class="nav">
				<button
					class="btn sm"
					type="button"
					onclick={() => (pageNo = Math.max(1, pageNo - 1))}
					disabled={pageNo <= 1}
				>
					Halaman sebelumnya
				</button>
				<span role="status">Halaman {pageNo} dari {total}</span>
				<button
					class="btn sm"
					type="button"
					onclick={() => (pageNo = Math.min(total, pageNo + 1))}
					disabled={pageNo >= total}
				>
					Halaman berikutnya
				</button>
			</div>

			<div class="stage" bind:this={stage} bind:clientWidth={stageWidth}>
				<canvas bind:this={pageCanvas} aria-label="Halaman {pageNo} dokumen"></canvas>
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex -->
				<div
					class="sig"
					role="group"
					tabindex="0"
					aria-label="Tanda tangan. Seret, atau geser dengan tombol panah. Tahan Shift untuk loncat lebih jauh."
					style:left="{fx * 100}%"
					style:top="{fy * 100}%"
					style:width="{widthPct}%"
					onpointerdown={sigDown}
					onpointermove={sigMove}
					onpointerup={sigUp}
					onpointercancel={sigUp}
					onkeydown={sigKeys}
				>
					<img src={sigUrl} alt="" draggable="false" />
				</div>
				{#if loadingPage}<p class="loading" role="status">Memuat halaman…</p>{/if}
			</div>

			<div class="fields">
				<label class="field">
					Ukuran: {widthPct}% dari lebar halaman
					<input type="range" min="8" max="70" bind:value={widthPct} disabled={busy} />
				</label>
				<label class="field">
					Dari kiri: {Math.round(fx * 100)}%
					<input
						type="range"
						min="0"
						max={Math.round(maxX * 100)}
						value={Math.round(fx * 100)}
						oninput={(e) => (fx = clamp(Number(e.currentTarget.value) / 100, 0, maxX))}
						disabled={busy}
					/>
				</label>
				<label class="field">
					Dari atas: {Math.round(fy * 100)}%
					<input
						type="range"
						min="0"
						max={Math.round(maxY * 100)}
						value={Math.round(fy * 100)}
						oninput={(e) => (fy = clamp(Number(e.currentTarget.value) / 100, 0, maxY))}
						disabled={busy}
					/>
				</label>
				<label class="field">
					Tempel di
					<select bind:value={applyTo} disabled={busy}>
						<option value="current">Halaman ini saja</option>
						<option value="first">Halaman pertama</option>
						<option value="last">Halaman terakhir</option>
						<option value="all">Semua halaman</option>
					</select>
				</label>
			</div>
		</section>

		<section class="step" aria-labelledby="s3">
			<h2 id="s3">3. Simpan</h2>
			<div class="actions">
				<button class="btn primary" type="button" onclick={save} disabled={busy}>
					{busy ? 'Menempelkan…' : 'Simpan PDF bertanda tangan'}
				</button>
			</div>
			<p class="muted note">
				Ini tanda tangan berupa gambar yang ditempel di halaman. Bukan tanda tangan digital
				bersertifikat, jadi tidak ada penanda keaslian di dalam berkasnya.
			</p>
		</section>
	{/if}
	{#if error}<p class="err" role="alert">{error}</p>{/if}
{/if}

<ResultList files={results} />

<style>
	.step {
		margin-top: 1.5rem;
		padding-top: 1.1rem;
		border-top: 1px solid var(--border);
	}
	.step h2 {
		font-size: 1.15rem;
		margin-bottom: 0.75rem;
	}
	.hint {
		margin: 0.6rem 0;
	}
	.pad {
		display: block;
		width: 100%;
		max-width: 560px;
		height: auto;
		margin-top: 0.6rem;
		background: #fff;
		border: 2px dashed var(--border-strong);
		border-radius: var(--r-btn);
		touch-action: none;
		cursor: crosshair;
	}
	.up {
		margin-top: 0.75rem;
	}
	.up-pv {
		cursor: default;
		background: repeating-conic-gradient(#e8eef5 0 25%, #fff 0 50%) 0 0 / 16px 16px;
	}
	.nav {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}
	.stage {
		position: relative;
		width: 100%;
		max-width: 680px;
		margin: 0 auto 1rem;
		background: #fff;
		border: 1px solid var(--border-strong);
		border-radius: 6px;
		box-shadow: 0 6px 0 -3px rgb(12 32 56 / 0.12);
		line-height: 0;
		overflow: hidden;
		touch-action: none;
	}
	.stage > canvas {
		display: block;
		width: 100%;
		height: auto;
	}
	.sig {
		position: absolute;
		cursor: grab;
		outline: 2px dashed var(--azure);
		outline-offset: 2px;
		touch-action: none;
	}
	.sig:active {
		cursor: grabbing;
	}
	.sig:focus-visible {
		outline: 3px solid var(--focus);
		outline-style: solid;
	}
	.sig img {
		display: block;
		width: 100%;
		height: auto;
		pointer-events: none;
	}
	.loading {
		position: absolute;
		inset: auto 0 0 0;
		margin: 0;
		padding: 0.4rem;
		background: rgb(255 255 255 / 0.85);
		color: #0c2038;
		font-size: 0.9rem;
		line-height: 1.4;
		text-align: center;
	}
	.note {
		max-width: 62ch;
		margin-top: 0.75rem;
	}
</style>
