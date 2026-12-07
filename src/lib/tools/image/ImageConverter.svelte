<script lang="ts">
	import { onDestroy } from 'svelte';
	import DropZone from '#lib/components/DropZone.svelte';
	import { FORMAT_MIME, outputName, type ImageFormat } from './convert';
	import type { WorkerRequest, WorkerResponse } from './convert.worker';
	import ConvertWorker from './convert.worker?worker';

	type Item = {
		id: number;
		file: File;
		status: 'idle' | 'working' | 'done' | 'error';
		url?: string;
		size?: number;
		error?: string;
	};

	let items = $state<Item[]>([]);
	let format = $state<ImageFormat>('webp');
	let quality = $state(0.85);
	let maxWidth = $state(0);
	let nextId = 0;

	const lossy = $derived(format !== 'png');
	const busy = $derived(items.some((i) => i.status === 'working'));
	const ready = $derived(items.filter((i) => i.status === 'done').length);

	let worker: Worker | undefined;
	const pending: Record<number, (r: WorkerResponse) => void> = {};

	function getWorker() {
		if (worker) return worker;
		worker = new ConvertWorker();
		worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
			pending[e.data.id]?.(e.data);
			delete pending[e.data.id];
		};
		return worker;
	}

	function run(file: File, id: number) {
		return new Promise<WorkerResponse>((resolve) => {
			pending[id] = resolve;
			getWorker().postMessage({
				id,
				file,
				opts: { format, quality, maxWidth }
			} satisfies WorkerRequest);
		});
	}

	function add(files: File[]) {
		const images = files.filter((f) => f.type.startsWith('image/'));
		items.push(...images.map((file) => ({ id: nextId++, file, status: 'idle' as const })));
	}

	function revoke(item: Item) {
		if (item.url) URL.revokeObjectURL(item.url);
	}

	function remove(id: number) {
		const i = items.findIndex((x) => x.id === id);
		if (i >= 0) {
			revoke(items[i]);
			items.splice(i, 1);
		}
	}

	function clear() {
		items.forEach(revoke);
		items = [];
	}

	async function convertAll() {
		for (const item of items) {
			revoke(item);
			item.url = undefined;
			item.status = 'working';
			const res = await run(item.file, item.id);
			if (res.ok) {
				item.url = URL.createObjectURL(res.blob);
				item.size = res.blob.size;
				item.status = 'done';
			} else {
				item.error = res.error;
				item.status = 'error';
			}
		}
	}

	const kb = (n: number) =>
		n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

	onDestroy(() => {
		items.forEach(revoke);
		worker?.terminate();
	});
</script>

<DropZone accept="image/*" label="Pilih gambar" onfiles={add} />

<fieldset class="opts" disabled={busy}>
	<legend class="visually-hidden">Pengaturan</legend>
	<label>
		Format hasil
		<select bind:value={format}>
			{#each Object.keys(FORMAT_MIME) as f (f)}
				<option value={f}>{f === 'jpeg' ? 'JPG' : f.toUpperCase()}</option>
			{/each}
		</select>
	</label>
	<label>
		Kualitas: {Math.round(quality * 100)}%
		<input type="range" min="0.1" max="1" step="0.05" bind:value={quality} disabled={!lossy} />
		{#if !lossy}<small>PNG tanpa kehilangan kualitas</small>{/if}
	</label>
	<label>
		Lebar maksimum (px)
		<input type="number" min="0" step="1" bind:value={maxWidth} placeholder="0 = ukuran asli" />
	</label>
</fieldset>

{#if items.length}
	<ul class="list">
		{#each items as item (item.id)}
			<li>
				<div class="name">
					<strong>{item.file.name}</strong>
					<small>
						{kb(item.file.size)}
						{#if item.status === 'done' && item.size}→ {kb(item.size)}{/if}
						{#if item.status === 'working'}, memproses…{/if}
						{#if item.status === 'error'}<span class="err">, {item.error}</span>{/if}
					</small>
				</div>
				{#if item.status === 'done' && item.url}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- blob: URL untuk unduhan, bukan navigasi aplikasi -->
					<a class="btn" href={item.url} download={outputName(item.file.name, format)}>Unduh</a>
				{/if}
				<button class="btn" onclick={() => remove(item.id)} disabled={item.status === 'working'}>
					Hapus
				</button>
			</li>
		{/each}
	</ul>

	<div class="actions">
		<button class="btn primary" onclick={convertAll} disabled={busy}>
			{busy ? 'Memproses…' : `Konversi ${items.length} gambar`}
		</button>
		<button class="btn" onclick={clear} disabled={busy}>Kosongkan</button>
		{#if ready}<small>{ready} selesai</small>{/if}
	</div>
{/if}

<style>
	.opts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: 1rem;
		margin: 1.5rem 0;
		padding: 1rem 1.1rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	.opts label {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		font-weight: 600;
		font-size: 0.9rem;
	}
	select,
	input[type='number'] {
		min-height: 44px;
		padding: 0 0.75rem;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	input[type='range'] {
		min-height: 44px;
		accent-color: var(--accent);
	}
	small {
		color: var(--muted);
		font-weight: 400;
	}
	.list {
		list-style: none;
		margin: 0 0 1rem;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.list li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.6rem 0.75rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	.name {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.name strong {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.err {
		color: var(--danger);
	}
	.actions {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}
</style>
