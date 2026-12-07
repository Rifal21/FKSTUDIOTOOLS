<script lang="ts">
	import { onMount } from 'svelte';
	import { listEngines, shortVersion, type EngineStatus } from '#lib/platform.js';

	interface Props {
		/** id program yang dibutuhkan tool ini. */
		engines: string[];
		/** true bila semua programnya ditemukan; dipakai induk untuk mengunci tombol proses. */
		ready?: boolean;
	}
	let { engines, ready = $bindable(false) }: Props = $props();

	let found = $state.raw<EngineStatus[] | null>(null);
	let failed = $state('');

	onMount(async () => {
		try {
			const all = await listEngines();
			found = engines.map(
				(id) =>
					all.find((e) => e.id === id) ?? {
						id,
						name: id,
						found: false,
						path: null,
						version: null,
						install: id
					}
			);
			ready = found.every((e) => e.found);
		} catch (e) {
			failed = e instanceof Error ? e.message : 'Gagal memeriksa program.';
		}
	});
</script>

{#if failed}
	<p class="err" role="alert">{failed}</p>
{:else if !found}
	<p class="muted" role="status">Memeriksa program yang dibutuhkan…</p>
{:else}
	{#each found as e (e.id)}
		{#if e.found}
			<p class="muted" role="status">{shortVersion(e.version) || e.name} terdeteksi.</p>
		{:else}
			<p class="err" role="alert">
				{e.name} belum terpasang di komputer ini, jadi tool ini belum bisa dipakai. Pasang paket
				<strong>{e.install}</strong>, lalu buka ulang aplikasi.
			</p>
		{/if}
	{/each}
{/if}
