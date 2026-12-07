<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import SmartDrop from '#lib/components/SmartDrop.svelte';
	import { groupByType, latest, formatDate, versionAnchor, TYPE_LABEL } from '#lib/changelog.js';
	import { iconForTool } from '#lib/icons.js';
	import { getTool } from '#lib/tools/registry.js';
	import type { ToolDefinition } from '#lib/tools/types.js';
	import EnginePanel from './EnginePanel.svelte';
	import { loadRecent } from './recent.js';

	// Pintasan ke pekerjaan yang paling sering dicari, dipilih manual.
	const SHORTCUT_SLUGS = [
		'office-to-pdf',
		'pdf-merge',
		'pdf-compress',
		'image-converter-all',
		'image-resize-batch',
		'media-fast'
	];

	const exists = (slug: string) => !!getTool(slug);
	const shortcuts = SHORTCUT_SLUGS.map(getTool).filter((t): t is ToolDefinition => !!t);
	let recent = $state<ToolDefinition[]>([]);

	onMount(() => {
		recent = loadRecent(exists)
			.map(getTool)
			.filter((t): t is ToolDefinition => !!t);
	});

	const news = latest.changes.filter((c) => c.type === 'baru' || c.type === 'diubah').slice(0, 4);
	const groups = groupByType(latest);
</script>

<svelte:head>
	<title>Beranda | FKStudio Tools</title>
</svelte:head>

<div class="home">
	<header class="intro">
		<h1>Mau mengerjakan apa?</h1>
		<p class="muted">Pilih file, atau pilih tool dari daftar. Semua berjalan di komputer ini.</p>
	</header>

	<div class="cols">
		<div class="main">
			<section aria-labelledby="mulai">
				<h2 id="mulai">Mulai dari file</h2>
				<SmartDrop />
			</section>

			<section aria-labelledby="terakhir">
				<h2 id="terakhir">Terakhir dipakai</h2>
				{#if recent.length}
					<ul class="quick">
						{#each recent as t (t.slug)}
							<li>
								<a class="swap-host" href={resolve('/tools/[slug]', { slug: t.slug })}>
									<span class="ico"><Icon name={iconForTool(t.slug, t.category)} size={20} /></span>
									<span>{t.name}</span>
								</a>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="empty">
						Belum ada. Tool yang kamu buka akan muncul di sini supaya mudah diulang.
					</p>
				{/if}
			</section>

			<section aria-labelledby="pintasan">
				<h2 id="pintasan">Pintasan</h2>
				<ul class="quick">
					{#each shortcuts as t (t.slug)}
						<li>
							<a class="swap-host" href={resolve('/tools/[slug]', { slug: t.slug })}>
								<span class="ico"><Icon name={iconForTool(t.slug, t.category)} size={20} /></span>
								<span>{t.name}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		</div>

		<div class="side">
			<EnginePanel />

			<section class="news" aria-labelledby="baru">
				<h2 id="baru">Baru di versi {latest.version}</h2>
				<p class="muted when">{formatDate(latest.date)}</p>
				<ul>
					{#each news as c, i (i)}
						<li><strong>{TYPE_LABEL[c.type]}.</strong> {c.text}</li>
					{/each}
				</ul>
				<a class="btn sm" href="{resolve('/rilis')}#{versionAnchor(latest.version)}">
					Lihat semua perubahan ({groups.reduce((n, g) => n + g.items.length, 0)})
				</a>
			</section>
		</div>
	</div>
</div>

<style>
	.home {
		max-width: 1180px;
		margin: 0 auto;
		padding: clamp(1rem, 3vw, 2rem);
	}
	.intro {
		margin-bottom: 1.5rem;
	}
	h1 {
		font-size: clamp(1.7rem, 3.4vw, 2.3rem);
		letter-spacing: -0.035em;
	}
	.intro p {
		margin: 0.35rem 0 0;
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(280px, 1fr);
		gap: 1.5rem;
		align-items: start;
	}
	.main {
		display: grid;
		gap: 1.75rem;
	}
	h2 {
		font-size: 1.15rem;
		margin-bottom: 0.7rem;
	}
	.quick {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
		gap: 0.5rem;
	}
	.quick a {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		min-height: 52px;
		padding: 0.3rem 0.8rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-btn);
		color: var(--text);
		font-weight: 700;
		text-decoration: none;
	}
	.ico {
		flex: none;
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: 10px;
		background: var(--surface-2);
	}
	.quick a:hover {
		background: var(--surface-2);
		border-color: var(--border-strong);
	}
	.empty {
		margin: 0;
		padding: 1rem 1.1rem;
		border: 1.5px dashed var(--border-strong);
		border-radius: var(--r-btn);
		color: var(--muted);
	}
	.side {
		display: grid;
		gap: 1.25rem;
	}
	.news {
		padding: 1.1rem 1.2rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-panel);
	}
	.news h2 {
		margin-bottom: 0.1rem;
	}
	.when {
		margin: 0 0 0.7rem;
		font-size: 0.9rem;
	}
	.news ul {
		margin: 0 0 1rem;
		padding-left: 1.1rem;
		display: grid;
		gap: 0.45rem;
		font-size: 0.93rem;
	}
	@media (max-width: 1100px) {
		.cols {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
