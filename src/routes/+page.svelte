<script lang="ts">
	import DesktopHome from '#lib/desktop/DesktopHome.svelte';
	import WebHome from '#lib/home/WebHome.svelte';
	import { platform } from '#lib/platform.svelte.js';
</script>

{#if platform.desktop}
	<DesktopHome />
{:else}
	<WebHome />
{/if}
