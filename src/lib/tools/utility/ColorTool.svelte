<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';
	import { formatColor, parseColor } from './color.js';

	let input = $state('#c2410c');

	const parsed = $derived(parseColor(input));
	const out = $derived(parsed ? formatColor(parsed) : null);
	const pickerValue = $derived(parsed ? formatColor({ ...parsed, a: 1 }).hex : '#000000');
</script>

<div class="fields">
	<label class="field">
		Warna (HEX, RGB, atau HSL)
		<input bind:value={input} spellcheck="false" aria-invalid={!parsed} />
		{#if !parsed}<small class="err">Format warna tidak dikenali.</small>{/if}
	</label>
	<label class="field">
		Pemilih warna
		<input
			type="color"
			value={pickerValue}
			oninput={(e) => (input = e.currentTarget.value)}
			style="width:100%;height:44px;padding:2px;background:var(--bg);border:1px solid var(--border);border-radius:8px"
		/>
	</label>
</div>

{#if out && parsed}
	<div
		class="swatch"
		style:background="rgba({parsed.r},{parsed.g},{parsed.b},{parsed.a})"
		role="img"
		aria-label="Pratinjau warna"
	></div>
	<ul class="list">
		{#each Object.entries(out) as [k, v] (k)}
			<li>
				<div class="grow">
					<strong>{k.toUpperCase()}</strong>
					<span class="mono">{v}</span>
				</div>
				<CopyButton text={v} />
			</li>
		{/each}
	</ul>
{/if}

<style>
	.swatch {
		height: 72px;
		border-radius: var(--radius);
		border: 1px solid var(--border);
		margin-bottom: 1rem;
		background-image: repeating-conic-gradient(#8884 0% 25%, transparent 0% 50%);
		background-size: 16px 16px;
		background-blend-mode: normal;
	}
</style>
