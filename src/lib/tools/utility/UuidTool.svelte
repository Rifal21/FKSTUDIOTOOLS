<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';

	let count = $state(5);
	let upper = $state(false);
	let hyphens = $state(true);
	let seed = $state(0);

	const ids = $derived.by(() => {
		void seed; // dependensi agar tombol "Buat ulang" memicu perhitungan
		if (typeof crypto === 'undefined') return [];
		const n = Math.min(100, Math.max(1, Math.floor(count) || 1));
		return Array.from({ length: n }, () => {
			let id: string = crypto.randomUUID();
			if (!hyphens) id = id.replaceAll('-', '');
			return upper ? id.toUpperCase() : id;
		});
	});
	const all = $derived(ids.join('\n'));
</script>

<div class="fields">
	<label class="field">
		Jumlah (1–100)
		<input type="number" min="1" max="100" bind:value={count} />
	</label>
	<label class="field check"><input type="checkbox" bind:checked={upper} /> Huruf besar</label>
	<label class="field check">
		<input type="checkbox" bind:checked={hyphens} /> Dengan tanda hubung
	</label>
</div>

<div class="actions">
	<button class="btn primary" onclick={() => seed++}>Buat ulang</button>
	<CopyButton text={all} label="Salin semua" />
</div>

<textarea readonly value={all} aria-label="Daftar UUID"></textarea>
<p class="muted">UUID v4 dibuat dengan generator acak aman milik browser (crypto.randomUUID).</p>
