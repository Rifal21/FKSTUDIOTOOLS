<script lang="ts">
	import '@fontsource-variable/plus-jakarta-sans';
	import '../app.css';
	import { onMount } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import favicon from '#lib/assets/favicon.svg';
	import Copyright from '#lib/components/Copyright.svelte';
	import ExternalLink from '#lib/components/ExternalLink.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import { prefersReducedMotion } from '#lib/motion.js';
	import AppShell from '#lib/desktop/AppShell.svelte';
	import { detectPlatform, platform } from '#lib/platform.svelte.js';
	import { APP_VERSION } from '#lib/version.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const home = $derived(resolve('/'));

	onMount(detectPlatform);

	// Pindah halaman dengan transisi: chip tool berpindah dari tile ke judul halaman.
	// Tidak dipakai di aplikasi desktop: View Transition mematikan webview WebKitGTK saat pindah
	// halaman di dalam aplikasi, dan ruang kerja lebih nyaman dengan perpindahan langsung.
	onNavigate((navigation) => {
		if (platform.desktop || !document.startViewTransition || prefersReducedMotion()) return;
		return new Promise((done) => {
			document.startViewTransition(async () => {
				done();
				await navigation.complete;
			});
		});
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{#if platform.desktop}
	<AppShell>
		{@render children()}
	</AppShell>
{:else}
	<a class="skip" href="#main">Lewati ke konten</a>

	<header class="top">
		<div class="wrap bar">
			<a class="brand" href={home} aria-label="FKStudio Tools, beranda">
				<span class="fk">FKStudio</span><span class="tools">Tools</span>
			</a>
			<nav class="links" aria-label="Utama">
				<a href="{home}#direktori"><Icon name="grid" size={20} />Semua tool</a>
				<a href="{home}#privasi"><Icon name="shield" size={20} />Privasi</a>
				<a href={resolve('/rilis')}><Icon name="list" size={20} />Perubahan</a>
				<a href={resolve('/lisensi')}><Icon name="book" size={20} />Lisensi</a>
			</nav>
			<a class="ver" href={resolve('/rilis')} aria-label="Versi {APP_VERSION}, lihat perubahan">
				v{APP_VERSION}
			</a>
			<ThemeToggle />
		</div>
	</header>

	<main id="main">
		{@render children()}
	</main>

	<footer class="foot">
		<div class="wrap foot-grid">
			<div>
				<p class="foot-brand"><span class="fk">FKStudio</span><span class="tools">Tools</span></p>
				<p class="muted">
					Alat konversi file untuk pekerjaan sehari-hari. Aplikasi desktop untuk Linux tersedia di
					<ExternalLink href="https://github.com/Rifal21/FKSTUDIOTOOLS/releases">
						halaman rilis GitHub
					</ExternalLink>.
				</p>
				<p class="muted">Versi {APP_VERSION}</p>
				<Copyright />
			</div>
			<nav aria-label="Tautan kaki">
				<a href="{home}#direktori"><Icon name="grid" size={20} />Semua tool</a>
				<a href="{home}#privasi"><Icon name="shield" size={20} />Cara kami menjaga privasi</a>
				<a href={resolve('/rilis')}><Icon name="list" size={20} />Perubahan dan riwayat versi</a>
				<a href={resolve('/lisensi')}><Icon name="book" size={20} />Lisensi dan atribusi</a>
			</nav>
		</div>
	</footer>
{/if}

<style>
	.skip {
		position: absolute;
		left: -999px;
		top: 0;
		z-index: 50;
		padding: 0.6rem 1rem;
		background: var(--sun);
		color: var(--on-sun);
		font-weight: 700;
		border-radius: 0 0 var(--r-btn) 0;
	}
	.skip:focus {
		left: 0;
	}

	.top {
		position: sticky;
		top: 0;
		z-index: 30;
		background: color-mix(in srgb, var(--bg) 90%, transparent);
		backdrop-filter: blur(10px);
		border-bottom: 1px solid var(--border);
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 1rem;
		min-height: 64px;
	}
	.brand,
	.foot-brand {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		gap: 0.3rem;
		font-weight: 800;
		font-size: 1.25rem;
		letter-spacing: -0.03em;
		color: var(--text);
		text-decoration: none;
		margin: 0;
	}
	.tools {
		padding: 0.05em 0.4em 0.12em;
		border-radius: 8px;
		background: var(--sun);
		color: var(--on-sun);
		transition: transform 0.3s var(--spring);
	}
	.brand:hover .tools {
		transform: rotate(-5deg) scale(1.06);
	}
	.links {
		display: flex;
		gap: 0.25rem;
		margin-left: auto;
	}
	.ver {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 0.7rem;
		border: 1.5px solid var(--border-strong);
		border-radius: var(--r-btn);
		color: var(--text);
		font-weight: 700;
		font-size: 0.9rem;
		text-decoration: none;
	}
	.ver:hover {
		background: var(--surface-2);
	}
	.links a {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		min-height: 44px;
		padding: 0 0.85rem;
		border-radius: var(--r-btn);
		color: var(--text);
		font-weight: 700;
		text-decoration: none;
		transition: background-color 0.2s;
	}
	.links a:hover {
		background: var(--surface-2);
	}
	@media (max-width: 640px) {
		.links {
			display: none;
		}
		.ver {
			margin-left: auto;
		}
	}

	main {
		min-height: 70vh;
	}

	.foot {
		margin-top: 4rem;
		padding-block: 2.5rem;
		border-top: 1px solid var(--border);
	}
	.foot-grid {
		display: flex;
		justify-content: space-between;
		gap: 2rem;
		flex-wrap: wrap;
	}
	.foot-grid p {
		max-width: 38ch;
		margin: 0.5rem 0 0;
	}
	.foot-grid :global(.copy) {
		margin-top: 0.5rem;
	}
	.foot nav {
		display: flex;
		flex-direction: column;
	}
	.foot nav a {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		min-height: 44px;
		font-weight: 600;
	}
</style>
