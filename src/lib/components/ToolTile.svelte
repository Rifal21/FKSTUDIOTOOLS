<script lang="ts">
	import { resolve } from '$app/paths';
	import { platform } from '#lib/platform.svelte.js';
	import type { TileLayout, ToolDefinition } from '#lib/tools/types.js';
	import Chip from './Chip.svelte';

	interface Props {
		tool: ToolDefinition;
		layout: TileLayout;
		index?: number;
	}
	let { tool, layout, index = 0 }: Props = $props();

	const size = $derived(
		layout === 'feature' ? 'xl' : layout === 'blocks' ? 'lg' : layout === 'compact' ? 'sm' : 'md'
	);
</script>

<a
	class="tile swap-host {layout} tone-{tool.category}"
	style:--i={index}
	href={resolve('/tools/[slug]', { slug: tool.slug })}
	title={layout === 'compact' ? tool.description : undefined}
>
	<Chip
		from={tool.glyph[0]}
		to={tool.glyph[1]}
		tone={tool.category}
		{size}
		name="chip-{tool.slug}"
	/>
	<span class="body">
		<strong class="name">{tool.name}</strong>
		{#if tool.desktopOnly && !platform.desktop}<span class="tag">Aplikasi desktop</span>{/if}
		<span class="desc">{tool.description}</span>
	</span>
</a>

<style>
	.tag {
		align-self: flex-start;
		padding: 0.1rem 0.55rem;
		border: 1.5px solid var(--border-strong);
		border-radius: 8px;
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--text);
	}
	.tile {
		display: flex;
		gap: 0.9rem;
		height: 100%;
		padding: 1.15rem 1.2rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-panel);
		color: var(--text);
		text-decoration: none;
		transition:
			transform 0.3s var(--spring),
			box-shadow 0.3s var(--ease),
			border-color 0.2s;
	}
	.tile:hover,
	.tile:focus-visible {
		transform: translateY(-5px);
		box-shadow: var(--lift);
		border-color: var(--azure);
	}
	.tile:active {
		transform: translateY(-1px);
		box-shadow: none;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}
	.name {
		font-weight: 800;
		letter-spacing: -0.01em;
		line-height: 1.2;
	}
	.desc {
		color: var(--muted);
		font-size: 0.92rem;
		line-height: 1.45;
	}

	/* Kategori dengan sedikit tool tampil besar dan berwarna matahari. */
	.feature {
		flex-direction: column;
		justify-content: space-between;
		gap: 1.4rem;
		min-height: 230px;
		padding: 1.5rem 1.6rem;
		background: var(--sun);
		border-color: transparent;
		color: var(--ink);
	}
	.feature .name {
		font-size: 1.6rem;
	}
	.feature .desc {
		color: var(--ink);
		font-size: 1rem;
	}

	.grid {
		flex-direction: column;
		gap: 1rem;
	}
	.grid .name {
		font-size: 1.15rem;
	}

	/* Kategori yang isinya berderet seperti daftar: baris, bukan kartu. */
	.rows {
		align-items: center;
		gap: 1.1rem;
		padding: 0.85rem 1.2rem;
	}
	.rows .name {
		font-size: 1.05rem;
	}

	.blocks {
		flex-direction: column;
		justify-content: space-between;
		gap: 1.2rem;
		min-height: 190px;
		padding: 1.4rem 1.5rem;
		background: var(--tone-media-bg);
		border-color: transparent;
		color: var(--tone-media-fg);
	}
	.blocks .name {
		font-size: 1.3rem;
	}
	.blocks .desc {
		color: inherit;
	}

	.compact {
		align-items: center;
		gap: 0.7rem;
		padding: 0.6rem 0.9rem 0.6rem 0.6rem;
	}
	.compact .name {
		font-size: 0.95rem;
	}
	.compact .desc {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	@media (max-width: 560px) {
		.rows {
			align-items: flex-start;
		}
	}
</style>
