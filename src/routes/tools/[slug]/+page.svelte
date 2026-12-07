<script lang="ts">
	import { onDestroy } from 'svelte';
	import { resolve } from '$app/paths';
	import Chip from '#lib/components/Chip.svelte';
	import ToolTile from '#lib/components/ToolTile.svelte';
	import { rememberTool } from '#lib/desktop/recent.js';
	import { clearPending } from '#lib/pending.js';
	import { platform } from '#lib/platform.svelte.js';
	import { categories, getTool, tools } from '#lib/tools/registry.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const Tool = $derived(data.Tool);
	const cat = $derived(categories.find((c) => c.id === data.meta.categoryId)!);
	const related = $derived(
		tools.filter((t) => t.category === cat.id && t.slug !== data.meta.slug).slice(0, 3)
	);

	onDestroy(clearPending);

	// Riwayat "terakhir dipakai" hanya dicatat di aplikasi desktop.
	$effect(() => {
		if (platform.desktop) rememberTool(data.meta.slug, (s) => !!getTool(s));
	});
</script>

<svelte:head>
	<title>{data.meta.name} | FKStudio Tools</title>
	<meta name="description" content={data.meta.description} />
</svelte:head>

<div class={platform.desktop ? 'page desk' : 'wrap page'}>
	{#if !platform.desktop}<nav class="crumb" aria-label="Navigasi">
			<a href={resolve('/')}>Semua tool</a>
			<span aria-hidden="true">/</span>
			<a href="{resolve('/')}#cat-{cat.id}">{cat.name}</a>
		</nav>{/if}

	<header class="th">
		<Chip
			from={data.meta.glyph[0]}
			to={data.meta.glyph[1]}
			tone={cat.id}
			size={platform.desktop ? 'lg' : 'xl'}
			name="chip-{data.meta.slug}"
			auto
		/>
		<div>
			<h1>{data.meta.name}</h1>
			<p class="desc">{data.meta.description}</p>
		</div>
	</header>

	<div class="bench">
		{#if data.meta.desktopOnly && !platform.desktop}
			<section class="only" aria-labelledby="only-h">
				<h2 id="only-h">Tool ini hanya ada di aplikasi desktop</h2>
				<p>{data.meta.desktopReason}</p>
				<p class="muted">
					Aplikasi desktop untuk Linux ada di
					<a href="https://github.com/Rifal21/FKSTUDIOTOOLS/releases">halaman rilis GitHub</a>. Tool
					lain di web tetap bisa dipakai tanpa memasang apa pun.
				</p>
			</section>
		{:else}
			<Tool />
		{/if}
	</div>

	{#if related.length && !platform.desktop}
		<section class="related" aria-labelledby="rel">
			<h2 id="rel">Tool lain di {cat.name}</h2>
			<ul>
				{#each related as t (t.slug)}
					<li><ToolTile tool={t} layout="grid" /></li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

<style>
	.page {
		padding-block: 1.5rem 1rem;
	}
	.desk {
		max-width: 1080px;
		margin: 0 auto;
		padding: clamp(1rem, 3vw, 2rem);
	}
	.desk .th {
		margin-bottom: 1.1rem;
	}
	.desk h1 {
		font-size: clamp(1.5rem, 3vw, 2rem);
	}
	.desk .desc {
		font-size: 1rem;
	}
	.desk .bench {
		border-radius: var(--r-panel);
	}
	.crumb {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin-bottom: 1.25rem;
		font-size: 0.92rem;
		color: var(--muted);
	}
	.crumb a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 600;
	}
	.th {
		display: flex;
		align-items: center;
		gap: clamp(1rem, 3vw, 1.75rem);
		margin-bottom: 1.75rem;
	}
	h1 {
		font-size: clamp(2rem, 5vw, 3.2rem);
		letter-spacing: -0.035em;
	}
	.desc {
		margin: 0.5rem 0 0;
		max-width: 60ch;
		color: var(--muted);
		font-size: 1.08rem;
	}
	.bench {
		padding: clamp(1rem, 3vw, 2rem);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-hero);
	}
	.only h2 {
		font-size: 1.3rem;
		margin-bottom: 0.5rem;
	}
	.only p {
		max-width: 60ch;
	}
	.related {
		margin-top: 3rem;
	}
	.related h2 {
		font-size: 1.35rem;
		margin-bottom: 1rem;
	}
	.related ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
		gap: 0.85rem;
	}
	@media (max-width: 560px) {
		.th {
			flex-direction: column;
			align-items: flex-start;
		}
	}
</style>
