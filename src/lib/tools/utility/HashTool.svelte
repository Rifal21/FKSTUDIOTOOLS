<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';
	import DropZone from '#lib/components/DropZone.svelte';
	import { errorMessage, formatBytes, readBytes } from '#lib/utils/file.js';
	import { ALGORITHMS, hashBytes, type Algorithm } from './hash.js';

	let source = $state<'text' | 'file'>('text');
	let text = $state('');
	let fileName = $state('');
	let fileSize = $state(0);
	let hashes = $state<Record<Algorithm, string> | null>(null);
	let busy = $state(false);
	let error = $state('');
	let compare = $state('');

	// Hash teks dihitung ulang setiap input berubah; hasil lama dibuang bila sudah basi.
	$effect(() => {
		if (source !== 'text') return;
		const value = text;
		let stale = false;
		hashBytes(new TextEncoder().encode(value))
			.then((h) => {
				if (!stale) hashes = h;
			})
			.catch(() => {
				if (!stale) hashes = null;
			});
		return () => (stale = true);
	});

	async function onFile(files: File[]) {
		const file = files[0];
		fileName = file.name;
		fileSize = file.size;
		busy = true;
		error = '';
		hashes = null;
		try {
			hashes = await hashBytes(await readBytes(file));
		} catch (e) {
			error = errorMessage(
				e,
				'File tidak bisa dibaca (mungkin terlalu besar untuk memori browser).'
			);
		} finally {
			busy = false;
		}
	}

	const target = $derived(compare.trim().toLowerCase());
	const matched = $derived(
		hashes && target ? ALGORITHMS.find((a) => hashes![a] === target) : undefined
	);
</script>

<div class="seg" role="group" aria-label="Sumber">
	<button aria-pressed={source === 'text'} onclick={() => ((source = 'text'), (hashes = null))}>
		Teks
	</button>
	<button aria-pressed={source === 'file'} onclick={() => ((source = 'file'), (hashes = null))}>
		File
	</button>
</div>

<div style="margin:1rem 0">
	{#if source === 'text'}
		<label class="field">
			Teks
			<textarea bind:value={text} spellcheck="false" placeholder="Ketik atau tempel teks"
			></textarea>
		</label>
	{:else}
		<DropZone accept="*/*" multiple={false} label="Pilih file" onfiles={onFile} />
		{#if fileName}<p class="muted">{fileName}, {formatBytes(fileSize)}</p>{/if}
	{/if}
</div>

{#if busy}<p>Menghitung…</p>{/if}
{#if error}<p class="err" role="alert">{error}</p>{/if}

{#if hashes}
	<ul class="list">
		{#each ALGORITHMS as a (a)}
			<li>
				<div class="grow">
					<strong>{a}</strong>
					<span class="mono">{hashes[a]}</span>
				</div>
				{#if matched === a}<strong style="color:var(--accent)">✓ cocok</strong>{/if}
				<CopyButton text={hashes[a]} />
			</li>
		{/each}
	</ul>
	<label class="field">
		Bandingkan dengan hash lain
		<input bind:value={compare} spellcheck="false" placeholder="Tempel hash untuk dicek" />
		{#if target}
			<small class={matched ? '' : 'err'}>
				{matched ? `Cocok dengan ${matched}.` : 'Tidak ada yang cocok.'}
			</small>
		{/if}
	</label>
{/if}
