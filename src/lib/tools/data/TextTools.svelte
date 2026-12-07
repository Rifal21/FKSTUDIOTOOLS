<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';
	import { convertCase, lineOp, textStats, type CaseMode, type LineOp } from './textops.js';

	let text = $state('');
	let history = $state<string[]>([]);

	const stats = $derived(textStats(text));

	const cases: [CaseMode, string][] = [
		['upper', 'HURUF BESAR'],
		['lower', 'huruf kecil'],
		['title', 'Title Case'],
		['sentence', 'Kalimat'],
		['camel', 'camelCase'],
		['pascal', 'PascalCase'],
		['snake', 'snake_case'],
		['kebab', 'kebab-case'],
		['constant', 'CONSTANT_CASE']
	];
	const lines: [LineOp, string][] = [
		['sort-asc', 'Urutkan A→Z'],
		['sort-desc', 'Urutkan Z→A'],
		['unique', 'Hapus duplikat'],
		['no-empty', 'Hapus baris kosong'],
		['trim', 'Rapikan spasi'],
		['reverse', 'Balik urutan']
	];

	function apply(next: string) {
		if (next === text) return;
		history.push(text);
		text = next;
	}
	function undo() {
		const prev = history.pop();
		if (prev !== undefined) text = prev;
	}

	const cells = $derived([
		['Kata', stats.words],
		['Karakter', stats.chars],
		['Tanpa spasi', stats.charsNoSpace],
		['Baris', stats.lines],
		['Kalimat', stats.sentences],
		['Paragraf', stats.paragraphs],
		['Waktu baca', `${stats.readingMinutes} mnt`]
	]);
</script>

<dl class="stats">
	{#each cells as [label, value] (label)}
		<div class="panel">
			<dt class="muted">{label}</dt>
			<dd>{typeof value === 'number' ? value.toLocaleString('id-ID') : value}</dd>
		</div>
	{/each}
</dl>

<label class="field">
	Teks
	<textarea bind:value={text} style="min-height:260px" placeholder="Ketik atau tempel teks di sini"
	></textarea>
</label>

<h2 class="h">Ubah huruf</h2>
<div class="actions" style="margin-top:0">
	{#each cases as [mode, label] (mode)}
		<button class="btn sm" onclick={() => apply(convertCase(text, mode))}>{label}</button>
	{/each}
</div>

<h2 class="h">Operasi baris</h2>
<div class="actions" style="margin-top:0">
	{#each lines as [op, label] (op)}
		<button class="btn sm" onclick={() => apply(lineOp(text, op))}>{label}</button>
	{/each}
</div>

<div class="actions">
	<button class="btn sm" onclick={undo} disabled={!history.length}>Urungkan</button>
	<CopyButton {text} />
	<button class="btn sm" onclick={() => apply('')} disabled={!text}>Kosongkan</button>
</div>

<style>
	.stats {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
		gap: 0.6rem;
		margin: 0 0 1.25rem;
	}
	.stats .panel {
		padding: 0.6rem 0.8rem;
	}
	dd {
		margin: 0;
		font-size: 1.35rem;
		font-weight: 700;
	}
	dt {
		font-size: 0.8rem;
	}
	.h {
		font-size: 1rem;
		margin: 1.25rem 0 0.6rem;
	}
</style>
