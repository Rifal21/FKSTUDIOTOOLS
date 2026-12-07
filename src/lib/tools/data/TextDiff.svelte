<script lang="ts">
	import { diffArrays, diffChars, diffLines, diffWords } from 'diff';

	let a = $state('');
	let b = $state('');
	let mode = $state<'lines' | 'words' | 'chars'>('lines');
	let ignoreCase = $state(false);

	const parts = $derived.by(() => {
		if (!a && !b) return [];
		if (mode === 'lines') {
			if (!ignoreCase) return diffLines(a, b);
			// diffLines tidak punya opsi ignoreCase bertipe; diffArrays punya comparator.
			const toLines = (t: string) => t.split(/(?<=\n)/);
			return diffArrays(toLines(a), toLines(b), {
				comparator: (x, y) => x.toLowerCase() === y.toLowerCase()
			}).map((p) => ({ ...p, value: p.value.join('') }));
		}
		return (mode === 'words' ? diffWords : diffChars)(a, b, { ignoreCase });
	});
	const stats = $derived({
		added: parts.filter((p) => p.added).reduce((n, p) => n + (p.count ?? 0), 0),
		removed: parts.filter((p) => p.removed).reduce((n, p) => n + (p.count ?? 0), 0)
	});
	const unit = $derived(mode === 'lines' ? 'baris' : mode === 'words' ? 'kata' : 'karakter');
	const same = $derived(parts.length > 0 && !stats.added && !stats.removed);
</script>

<div class="cols">
	<label class="field">
		Teks asli
		<textarea bind:value={a} spellcheck="false"></textarea>
	</label>
	<label class="field">
		Teks baru
		<textarea bind:value={b} spellcheck="false"></textarea>
	</label>
</div>

<div class="actions">
	<div class="seg" role="group" aria-label="Tingkat perbandingan">
		<button aria-pressed={mode === 'lines'} onclick={() => (mode = 'lines')}>Baris</button>
		<button aria-pressed={mode === 'words'} onclick={() => (mode = 'words')}>Kata</button>
		<button aria-pressed={mode === 'chars'} onclick={() => (mode = 'chars')}>Karakter</button>
	</div>
	<label class="field check">
		<input type="checkbox" bind:checked={ignoreCase} /> Abaikan huruf besar/kecil
	</label>
</div>

{#if parts.length}
	<p aria-live="polite" class="muted">
		{#if same}Kedua teks identik.{:else}<span class="ins-t">+{stats.added}</span> ·
			<span class="del-t">−{stats.removed}</span>
			{unit}{/if}
	</p>
	<pre class="diff panel">{#each parts as p, i (i)}<span class:add={p.added} class:del={p.removed}
				>{p.value}</span
			>{/each}</pre>
{/if}

<style>
	.diff {
		white-space: pre-wrap;
		word-break: break-word;
		font-family: var(--mono);
		font-size: 0.9rem;
		margin: 0;
	}
	.add {
		background: color-mix(in srgb, #16a34a 28%, transparent);
	}
	.del {
		background: color-mix(in srgb, #dc2626 28%, transparent);
		text-decoration: line-through;
	}
	.ins-t {
		color: #16a34a;
		font-weight: 700;
	}
	.del-t {
		color: var(--danger);
		font-weight: 700;
	}
</style>
