<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';
	import { convertUnit, formatNumber, unitGroups } from './units.js';

	let groupId = $state('length');
	let from = $state('km');
	let to = $state('m');
	let value = $state(1);

	const group = $derived(unitGroups.find((g) => g.id === groupId)!);
	const result = $derived(
		Number.isFinite(value) && value !== null
			? formatNumber(convertUnit(value, groupId, from, to))
			: '-'
	);

	function pickGroup(id: string) {
		groupId = id;
		const g = unitGroups.find((x) => x.id === id)!;
		from = g.units[0].id;
		to = g.units[Math.min(1, g.units.length - 1)].id;
	}
</script>

<div class="fields">
	<label class="field">
		Jenis
		<select value={groupId} onchange={(e) => pickGroup(e.currentTarget.value)}>
			{#each unitGroups as g (g.id)}<option value={g.id}>{g.name}</option>{/each}
		</select>
	</label>
	<label class="field">
		Nilai
		<input type="number" step="any" bind:value />
	</label>
	<label class="field">
		Dari
		<select bind:value={from}>
			{#each group.units as u (u.id)}<option value={u.id}>{u.name}</option>{/each}
		</select>
	</label>
	<label class="field">
		Ke
		<select bind:value={to}>
			{#each group.units as u (u.id)}<option value={u.id}>{u.name}</option>{/each}
		</select>
	</label>
</div>

<div class="panel result" aria-live="polite">
	<span class="muted">Hasil</span>
	<strong class="mono big">{result}</strong>
	<CopyButton text={result} />
</div>

<style>
	.result {
		display: flex;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
	}
	.big {
		font-size: 1.6rem;
		flex: 1;
	}
</style>
