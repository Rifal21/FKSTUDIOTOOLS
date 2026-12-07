<script lang="ts">
	import type { Snippet } from 'svelte';
	import { invokeNative } from '#lib/platform.js';
	import { platform } from '#lib/platform.svelte.js';

	interface Props {
		href: string;
		children: Snippet;
	}
	let { href, children }: Props = $props();
	let failed = $state('');

	// Di aplikasi desktop, webview tidak boleh berpindah ke situs luar: buka di browser sistem.
	async function open(e: MouseEvent) {
		if (!platform.desktop) return;
		e.preventDefault();
		failed = '';
		try {
			await invokeNative('open_external', { url: href });
		} catch (err) {
			failed = err instanceof Error ? err.message : 'Browser tidak bisa dibuka.';
		}
	}
</script>

<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- tautan ke situs luar, bukan rute aplikasi -->
<a {href} target="_blank" rel="noopener noreferrer" onclick={open}>{@render children()}</a>
{#if failed}<span class="visually-hidden" role="alert">{failed}</span>{/if}
