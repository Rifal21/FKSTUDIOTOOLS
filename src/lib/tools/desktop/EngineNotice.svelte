<script lang="ts">
	import { onMount } from 'svelte';
	import { listEngines, type EngineStatus } from '#lib/platform.js';

	interface Props {
		engine: string;
		/** true bila programnya ditemukan; dipakai induk untuk mengunci tombol proses. */
		ready?: boolean;
	}
	let { engine, ready = $bindable(false) }: Props = $props();

	let status = $state<EngineStatus | null>(null);
	let failed = $state('');

	onMount(async () => {
		try {
			status = (await listEngines()).find((e) => e.id === engine) ?? null;
			ready = !!status?.found;
		} catch (e) {
			failed = e instanceof Error ? e.message : 'Gagal memeriksa program.';
		}
	});
</script>

{#if failed}
	<p class="err" role="alert">{failed}</p>
{:else if !status}
	<p class="muted" role="status">Memeriksa program yang dibutuhkan…</p>
{:else if status.found}
	<p class="muted" role="status">
		{status.version ?? status.name} terdeteksi.
	</p>
{:else}
	<p class="err" role="alert">
		{status.name} belum terpasang di komputer ini, jadi tool ini belum bisa dipakai. Pasang paket
		<strong>{status.install}</strong>, lalu buka ulang aplikasi.
	</p>
{/if}
