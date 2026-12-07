<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';
	import { errorMessage } from '#lib/utils/file.js';
	import { urlDecode, urlEncode, type UrlMode } from './encoding.js';

	let mode = $state<'encode' | 'decode'>('encode');
	let scope = $state<UrlMode>('component');
	let input = $state('');

	const result = $derived.by(() => {
		if (!input) return { out: '', error: '' };
		try {
			return { out: (mode === 'encode' ? urlEncode : urlDecode)(input, scope), error: '' };
		} catch (e) {
			return { out: '', error: errorMessage(e) };
		}
	});
</script>

<div class="actions" style="margin-top:0">
	<div class="seg" role="group" aria-label="Mode">
		<button aria-pressed={mode === 'encode'} onclick={() => (mode = 'encode')}>Encode</button>
		<button aria-pressed={mode === 'decode'} onclick={() => (mode = 'decode')}>Decode</button>
	</div>
	<label class="field" style="flex-direction:row;align-items:center">
		Cakupan
		<select bind:value={scope} style="width:auto">
			<option value="component">Komponen (query/parameter)</option>
			<option value="full">URL utuh</option>
		</select>
	</label>
</div>

<div class="cols">
	<label class="field">
		Input
		<textarea bind:value={input} spellcheck="false"></textarea>
	</label>
	<label class="field">
		Hasil
		<textarea readonly value={result.out} aria-invalid={!!result.error}></textarea>
	</label>
</div>
{#if result.error}<p class="err" role="alert">{result.error}</p>{/if}
<div class="actions"><CopyButton text={result.out} /></div>
