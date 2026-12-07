<script lang="ts">
	interface Props {
		start: string;
		end: string;
	}
	let { start = $bindable(), end = $bindable() }: Props = $props();
</script>

<label class="field">
	Potong: mulai
	<input bind:value={start} placeholder="mis. 0:10 (kosong = awal)" inputmode="decimal" />
</label>
<label class="field">
	Potong: selesai
	<input bind:value={end} placeholder="mis. 1:30 (kosong = akhir)" inputmode="decimal" />
</label>
