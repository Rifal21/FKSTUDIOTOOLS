<script lang="ts">
	import { onMount, tick, type Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { APP_VERSION } from '#lib/version.js';
	import { engineState, loadEngines } from './engines.svelte.js';
	import Sidebar from './Sidebar.svelte';

	let { children }: { children: Snippet } = $props();

	let narrow = $state(false);
	let drawer = $state(false);
	let main = $state<HTMLElement>();
	let menuBtn = $state<HTMLButtonElement>();
	let sidebar = $state<{ focusSearch: () => void }>();

	const ready = $derived(engineState.list?.filter((e) => e.found).length ?? 0);
	const total = $derived(engineState.list?.length ?? 0);
	const missing = $derived(total - ready);

	onMount(() => {
		const mq = matchMedia('(max-width: 900px)');
		const sync = () => {
			narrow = mq.matches;
			if (!narrow) drawer = false;
		};
		sync();
		mq.addEventListener('change', sync);
		void loadEngines();
		return () => mq.removeEventListener('change', sync);
	});

	// Halaman baru selalu mulai dari atas, karena yang bergulir adalah panel utama, bukan jendela.
	afterNavigate(() => main?.scrollTo({ top: 0 }));

	async function openDrawer() {
		drawer = true;
		await tick();
		sidebar?.focusSearch();
	}
	function closeDrawer(restore = true) {
		drawer = false;
		if (restore) menuBtn?.focus();
	}

	function onKey(e: KeyboardEvent) {
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			if (narrow && !drawer) void openDrawer();
			else sidebar?.focusSearch();
		} else if (e.key === 'Escape' && drawer) {
			closeDrawer();
		}
	}
</script>

<svelte:window onkeydown={onKey} />

<a class="skip" href="#main">Lewati ke konten</a>

<div class="shell">
	{#if narrow}
		<header class="bar">
			<button
				bind:this={menuBtn}
				class="btn menu"
				aria-expanded={drawer}
				aria-controls="sidebar"
				onclick={openDrawer}
			>
				<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
					<path
						d="M3 5h14M3 10h14M3 15h14"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
					/>
				</svg>
				Menu
			</button>
			<a class="brand" href={resolve('/')} aria-label="FKStudio Tools, beranda">
				<span class="fk">FKStudio</span><span class="tools">Tools</span>
			</a>
		</header>
	{/if}

	<div id="sidebar" class="nav" class:drawer={narrow} class:open={drawer} inert={narrow && !drawer}>
		<Sidebar bind:this={sidebar} onnavigate={() => closeDrawer(false)} />
	</div>
	{#if narrow && drawer}
		<button class="backdrop" tabindex="-1" aria-label="Tutup menu" onclick={() => closeDrawer()}
		></button>
	{/if}

	<main id="main" bind:this={main} tabindex="-1">
		{@render children()}
	</main>

	<footer class="status">
		<a href={resolve('/')} class="eng" title="Lihat program yang terdeteksi di beranda">
			{#if engineState.error}
				Program belum bisa diperiksa
			{:else if !engineState.list}
				Memeriksa program…
			{:else if missing === 0}
				Semua program siap ({ready} dari {total})
			{:else}
				{ready} dari {total} program siap, {missing} belum terpasang
			{/if}
		</a>
		<a href={resolve('/rilis')} class="ver">Versi {APP_VERSION}</a>
	</footer>
</div>

<style>
	.skip {
		position: absolute;
		left: -999px;
		top: 0;
		z-index: 80;
		padding: 0.6rem 1rem;
		background: var(--sun);
		color: var(--on-sun);
		font-weight: 700;
		border-radius: 0 0 var(--r-btn) 0;
	}
	.skip:focus {
		left: 0;
	}
	.shell {
		display: grid;
		grid-template-columns: 288px minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr) auto;
		grid-template-areas:
			'nav main'
			'status status';
		height: 100dvh;
		background: var(--bg);
	}
	.nav {
		grid-area: nav;
		min-height: 0;
	}
	main {
		grid-area: main;
		min-width: 0;
		overflow-y: auto;
		outline: none;
	}
	.status {
		grid-area: status;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		min-height: 36px;
		padding: 0 1rem;
		background: var(--surface);
		border-top: 1px solid var(--border);
		font-size: 0.85rem;
		font-weight: 600;
	}
	.status a {
		display: inline-flex;
		align-items: center;
		min-height: 36px;
		color: var(--text);
		text-decoration: none;
	}
	.status a:hover {
		text-decoration: underline;
	}
	.ver {
		flex: none;
		white-space: nowrap;
		color: var(--muted) !important;
	}

	/* Layar sempit: panel samping menjadi laci yang dibuka lewat tombol Menu. */
	@media (max-width: 900px) {
		.shell {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto minmax(0, 1fr) auto;
			grid-template-areas:
				'bar'
				'main'
				'status';
		}
		.bar {
			grid-area: bar;
			display: flex;
			align-items: center;
			gap: 0.75rem;
			padding: 0.5rem 0.85rem;
			background: var(--surface);
			border-bottom: 1px solid var(--border);
		}
		.menu {
			gap: 0.5rem;
		}
		.brand {
			display: inline-flex;
			align-items: center;
			min-height: 44px;
			gap: 0.3rem;
			font-weight: 800;
			font-size: 1.1rem;
			letter-spacing: -0.03em;
			color: var(--text);
			text-decoration: none;
		}
		.tools {
			padding: 0.05em 0.4em 0.12em;
			border-radius: 8px;
			background: var(--sun);
			color: var(--on-sun);
		}
		.nav.drawer {
			position: fixed;
			inset: 0 auto 0 0;
			z-index: 60;
			width: min(320px, 88vw);
			transform: translateX(-102%);
			visibility: hidden;
			transition:
				transform 0.25s var(--ease),
				visibility 0s linear 0.25s;
			box-shadow: 8px 0 32px rgb(0 0 0 / 0.25);
		}
		.nav.drawer.open {
			transform: none;
			visibility: visible;
			transition: transform 0.25s var(--ease);
		}
		.backdrop {
			position: fixed;
			inset: 0;
			z-index: 55;
			border: 0;
			background: rgb(6 20 36 / 0.55);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.nav.drawer,
		.nav.drawer.open {
			transition: none;
		}
	}
</style>
