<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { asset } from '$app/paths';
	import DropZone from '#lib/components/DropZone.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { leave, pop } from '#lib/motion.js';
	import { describeErrors, runBatch } from '#lib/utils/batch.js';
	import { errorMessage, formatBytes } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import { loadModelBytes, isModelCached } from './bgmodel.js';
	import type { BgEngine } from './bgengine.js';
	import {
		BACKDROP_PRESETS,
		BG_MODELS,
		BG_MODEL_LIST,
		hexToRgb,
		type Backdrop,
		type BgModelId
	} from './bgremove.js';
	import { outName } from './canvas.js';

	interface Preview {
		name: string;
		url: string;
	}

	let files = $state.raw<File[]>([]);
	let modelId = $state<BgModelId>('cepat');
	let backdropId = $state('transparan');
	let custom = $state('#2a9d8f');
	let busy = $state(false);
	let status = $state('');
	let progress = $state<number | null>(null);
	let error = $state('');
	let results = $state.raw<OutFile[]>([]);
	let previews = $state.raw<Preview[]>([]);
	let cached = $state<Record<BgModelId, boolean>>({ cepat: false, teliti: false });

	let engine: BgEngine | undefined;
	let abort: AbortController | undefined;

	const model = $derived(BG_MODELS[modelId]);
	const backdropColor = $derived(
		backdropId === 'lain'
			? custom
			: (BACKDROP_PRESETS.find((p) => p.id === backdropId)?.color ?? null)
	);

	async function refreshCached() {
		const [a, b] = await Promise.all(BG_MODEL_LIST.map(isModelCached));
		cached = { cepat: a, teliti: b };
	}
	onMount(() => void refreshCached());

	function clearResults() {
		for (const p of previews) URL.revokeObjectURL(p.url);
		previews = [];
		results = [];
	}

	function add(list: File[]) {
		const images = list.filter((f) => f.type.startsWith('image/'));
		if (!images.length) {
			error = 'Pilih file gambar.';
			return;
		}
		error = '';
		files = [...files, ...images];
		clearResults();
	}

	function cancel() {
		abort?.abort();
		engine?.dispose();
	}

	async function run() {
		busy = true;
		error = '';
		clearResults();
		progress = null;
		abort = new AbortController();
		const { signal } = abort;
		const backdrop: Backdrop = backdropColor ? hexToRgb(backdropColor) : null;
		const m = model;
		try {
			status = cached[m.id] ? 'Membaca model dari perangkat…' : 'Menghubungi server model…';
			const { bytes } = await loadModelBytes(m, {
				signal,
				onProgress: (got, total) => {
					progress = total ? got / total : null;
					status = `Mengunduh model ${formatBytes(got)} dari ${formatBytes(total)}`;
				}
			});
			cached = { ...cached, [m.id]: true };

			status = 'Menyiapkan model…';
			progress = null;
			// Mesin dan pemrosesnya dimuat saat dibutuhkan, tidak ikut paket halaman awal.
			const [{ BgEngine }, { removeBackground }] = await Promise.all([
				import('./bgengine.js'),
				import('./bgrun.js')
			]);
			engine = new BgEngine();
			await engine.load(
				bytes,
				new URL(asset('ort/ort-wasm-simd-threaded.wasm'), location.href).href
			);

			const fresh: Preview[] = [];
			const { outs, errors } = await runBatch(
				files,
				async (file, i) => {
					if (signal.aborted) throw new Error('Dibatalkan.');
					status = `Memproses ${i + 1} dari ${files.length}: ${file.name}`;
					progress = i / files.length;
					const r = await removeBackground(file, m, engine!, backdrop);
					if (r.covered < 0.005) {
						throw new Error(
							'Tidak ada objek yang terdeteksi. Coba ketelitian Teliti, atau gambar dengan objek yang lebih jelas.'
						);
					}
					const name = outName(file.name, backdrop ? '-ganti-latar' : '-tanpa-latar', 'image/png');
					fresh.push({ name, url: URL.createObjectURL(r.blob) });
					return {
						name,
						blob: r.blob,
						note:
							r.covered > 0.97
								? `Hampir seluruh gambar dianggap objek, latarnya mungkin tidak terpisah jelas. ${r.width}x${r.height}`
								: `Model ${m.label}, ${r.width}x${r.height}`
					};
				},
				(done, total) => (progress = done / total)
			);
			if (signal.aborted) {
				for (const p of fresh) URL.revokeObjectURL(p.url);
				status = '';
				error = 'Dibatalkan.';
				return;
			}
			results = outs;
			previews = fresh;
			if (errors.length) error = describeErrors(errors);
		} catch (e) {
			error = signal.aborted ? 'Dibatalkan.' : errorMessage(e, 'Gagal menghapus latar.');
		} finally {
			engine?.dispose();
			engine = undefined;
			abort = undefined;
			busy = false;
			status = '';
			progress = null;
		}
	}

	onDestroy(() => {
		cancel();
		for (const p of previews) URL.revokeObjectURL(p.url);
	});
</script>

<DropZone accept="image/*" label="Pilih gambar" onfiles={add} />

{#if files.length}
	<ul class="files">
		{#each files as f, i (f)}
			<li in:pop out:leave>
				<div class="grow">
					<strong class="trunc">{f.name}</strong>
					<small class="muted">{formatBytes(f.size)}</small>
				</div>
				<button
					class="btn sm"
					disabled={busy}
					onclick={() => {
						files = files.filter((_, k) => k !== i);
						clearResults();
					}}
					aria-label="Hapus {f.name} dari daftar"
				>
					Hapus
				</button>
			</li>
		{/each}
	</ul>
{/if}

<div class="fields">
	<div class="field">
		<span id="bg-model">Ketelitian</span>
		<div class="seg" role="group" aria-labelledby="bg-model">
			{#each BG_MODEL_LIST as m (m.id)}
				<button
					type="button"
					aria-pressed={modelId === m.id}
					disabled={busy}
					onclick={() => (modelId = m.id)}
				>
					{m.label}
				</button>
			{/each}
		</div>
		<small>{model.hint}</small>
		<small>
			{#if cached[modelId]}
				Model sudah tersimpan di perangkat ({formatBytes(model.bytes)}).
			{:else}
				Pemakaian pertama mengunduh model {formatBytes(model.bytes)}, lalu tersimpan di perangkat.
			{/if}
		</small>
	</div>

	<div class="field">
		<span id="bg-back">Latar baru</span>
		<div class="opts" role="group" aria-labelledby="bg-back">
			{#each BACKDROP_PRESETS as p (p.id)}
				<button
					type="button"
					aria-pressed={backdropId === p.id}
					disabled={busy}
					onclick={() => (backdropId = p.id)}
				>
					{#if p.color}<span class="dot" style="background:{p.color}" aria-hidden="true"
						></span>{/if}
					{p.label}
				</button>
			{/each}
			<button
				type="button"
				aria-pressed={backdropId === 'lain'}
				disabled={busy}
				onclick={() => (backdropId = 'lain')}
			>
				Warna lain
			</button>
		</div>
		{#if backdropId === 'lain'}
			<label class="pick">
				<input type="color" bind:value={custom} disabled={busy} aria-label="Pilih warna latar" />
				<span class="mono">{custom}</span>
			</label>
		{/if}
		<small>
			{backdropColor
				? 'Hasil berupa PNG dengan latar warna ini.'
				: 'Hasil berupa PNG transparan, siap ditempel di desain lain.'}
		</small>
	</div>
</div>

<div class="actions">
	<button class="btn primary" onclick={run} disabled={busy || !files.length}>
		{busy ? 'Memproses…' : files.length ? `Hapus latar dari ${files.length} gambar` : 'Hapus latar'}
	</button>
	{#if busy}
		<button class="btn" onclick={cancel}>Batalkan</button>
	{:else if files.length}
		<button
			class="btn"
			onclick={() => {
				files = [];
				clearResults();
			}}
		>
			Kosongkan daftar
		</button>
	{/if}
</div>

<div aria-live="polite">
	{#if busy}
		<p class="muted">{status}</p>
		{#if progress === null}
			<progress style="width:100%" aria-label="Sedang bekerja"></progress>
		{:else}
			<progress value={progress} max="1" style="width:100%" aria-label="Kemajuan"></progress>
		{/if}
	{/if}
</div>
{#if error}<p class="err" role="alert" style="white-space: pre-line">{error}</p>{/if}

{#if previews.length}
	<ul class="shots" aria-label="Pratinjau hasil">
		{#each previews as p (p.url)}
			<li in:pop>
				<div class="checker" class:solid={!!backdropColor}>
					<img src={p.url} alt="Hasil {p.name}" />
				</div>
				<small class="trunc muted">{p.name}</small>
			</li>
		{/each}
	</ul>
{/if}
<ResultList files={results} zipName="gambar-tanpa-latar.zip" />

<p class="muted how">
	Gambarmu tidak diunggah dan diproses sepenuhnya di perangkat ini. Yang diunduh hanya berkas model
	({model.source}, lisensi {model.license}) dari Hugging Face, dan keasliannya diperiksa sebelum
	dipakai.
</p>

<style>
	.files {
		list-style: none;
		margin: 1rem 0 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}
	.files li {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.6rem 0.9rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-btn);
	}
	.opts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.opts button {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		min-height: 44px;
		padding: 0 1rem;
		border: 1.5px solid var(--border-strong);
		border-radius: var(--r-btn);
		background: var(--surface);
		font-weight: 700;
		cursor: pointer;
	}
	.opts button:hover:not([aria-pressed='true']) {
		background: var(--surface-2);
	}
	.opts button[aria-pressed='true'] {
		background: var(--azure);
		border-color: var(--azure);
		color: var(--on-azure);
	}
	.files .btn {
		min-height: 44px;
	}
	.dot {
		width: 0.9rem;
		height: 0.9rem;
		border-radius: 50%;
		border: 1.5px solid var(--border-strong);
	}
	.pick {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		font-weight: 600;
	}
	.pick input {
		width: 48px;
		height: 44px;
		padding: 2px;
		background: var(--field);
		border: 1.5px solid var(--border-strong);
		border-radius: var(--r-field);
	}
	.shots {
		list-style: none;
		margin: 1.25rem 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
		gap: 0.9rem;
	}
	.shots li {
		display: grid;
		gap: 0.35rem;
	}
	.checker {
		display: grid;
		place-items: center;
		min-height: 160px;
		padding: 0.4rem;
		border: 1px solid var(--border);
		border-radius: var(--r-btn);
		background-color: var(--surface);
		background-image:
			linear-gradient(
				45deg,
				var(--surface-2) 25%,
				transparent 25%,
				transparent 75%,
				var(--surface-2) 75%
			),
			linear-gradient(
				45deg,
				var(--surface-2) 25%,
				transparent 25%,
				transparent 75%,
				var(--surface-2) 75%
			);
		background-size: 20px 20px;
		background-position:
			0 0,
			10px 10px;
	}
	.checker.solid {
		background-image: none;
	}
	.checker img {
		max-width: 100%;
		max-height: 260px;
		object-fit: contain;
	}
	.how {
		max-width: 62ch;
	}
</style>
