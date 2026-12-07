<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';
	import { baseName, downloadBlob, errorMessage } from '#lib/utils/file.js';
	import { processJson } from './json.js';

	let input = $state('');
	let mode = $state<'format' | 'minify'>('format');
	let indent = $state<'2' | '4' | 'tab'>('2');
	let sortKeys = $state(false);

	const result = $derived.by(() => {
		if (!input.trim()) return { out: '', error: '' };
		try {
			return {
				out: processJson(input, {
					mode,
					sortKeys,
					indent: indent === 'tab' ? 'tab' : (Number(indent) as 2 | 4)
				}),
				error: ''
			};
		} catch (e) {
			return { out: '', error: errorMessage(e) };
		}
	});
</script>

<div class="actions" style="margin-top:0">
	<div class="seg" role="group" aria-label="Mode">
		<button aria-pressed={mode === 'format'} onclick={() => (mode = 'format')}>Rapikan</button>
		<button aria-pressed={mode === 'minify'} onclick={() => (mode = 'minify')}>Minify</button>
	</div>
	{#if mode === 'format'}
		<label class="field" style="flex-direction:row;align-items:center">
			Indentasi
			<select bind:value={indent} style="width:auto">
				<option value="2">2 spasi</option>
				<option value="4">4 spasi</option>
				<option value="tab">Tab</option>
			</select>
		</label>
	{/if}
	<label class="field check"><input type="checkbox" bind:checked={sortKeys} /> Urutkan kunci</label>
</div>

<div class="cols">
	<label class="field">
		Input
		<textarea
			bind:value={input}
			spellcheck="false"
			style="min-height:360px"
			placeholder="Tempel JSON di sini"></textarea>
	</label>
	<label class="field">
		Hasil
		<textarea readonly value={result.out} style="min-height:360px" aria-invalid={!!result.error}
		></textarea>
	</label>
</div>

<div aria-live="polite">
	{#if result.error}
		<p class="err" role="alert">JSON tidak valid: {result.error}</p>
	{:else if result.out}
		<p class="muted">JSON valid, {result.out.length.toLocaleString('id-ID')} karakter</p>
	{/if}
</div>

<div class="actions">
	<CopyButton text={result.out} />
	<button
		class="btn sm"
		disabled={!result.out}
		onclick={() =>
			downloadBlob(
				new Blob([result.out], { type: 'application/json' }),
				baseName('data') + '.json'
			)}
	>
		Unduh .json
	</button>
</div>
