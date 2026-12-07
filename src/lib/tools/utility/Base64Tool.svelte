<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';
	import { errorMessage } from '#lib/utils/file.js';
	import { fromBase64, toBase64 } from './encoding.js';

	let mode = $state<'encode' | 'decode'>('encode');
	let input = $state('');
	let urlSafe = $state(false);

	const result = $derived.by(() => {
		if (!input) return { out: '', error: '' };
		try {
			return { out: mode === 'encode' ? toBase64(input, urlSafe) : fromBase64(input), error: '' };
		} catch (e) {
			return { out: '', error: errorMessage(e) };
		}
	});
</script>

<div class="seg" role="group" aria-label="Mode">
	<button aria-pressed={mode === 'encode'} onclick={() => (mode = 'encode')}>Encode</button>
	<button aria-pressed={mode === 'decode'} onclick={() => (mode = 'decode')}>Decode</button>
</div>

<div class="cols" style="margin-top:1rem">
	<label class="field">
		Input
		<textarea bind:value={input} spellcheck="false" placeholder="Tempel teks di sini"></textarea>
	</label>
	<label class="field">
		Hasil
		<textarea readonly value={result.out} aria-invalid={!!result.error}></textarea>
	</label>
</div>

{#if result.error}<p class="err" role="alert">{result.error}</p>{/if}

<div class="actions">
	{#if mode === 'encode'}
		<label class="field check">
			<input type="checkbox" bind:checked={urlSafe} /> URL-safe (tanpa + / =)
		</label>
	{/if}
	<CopyButton text={result.out} />
	<button class="btn sm" onclick={() => (input = result.out)} disabled={!result.out}>
		Pakai hasil sebagai input
	</button>
</div>
