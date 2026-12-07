<script lang="ts">
	import { resolve } from '$app/paths';
	import Chip from '#lib/components/Chip.svelte';
	import {
		SCOPE_LABEL,
		TYPE_HINT,
		TYPE_LABEL,
		TYPE_ORDER,
		formatDate,
		groupByType,
		latest,
		releases,
		versionAnchor
	} from '#lib/changelog.js';
	import { platform } from '#lib/platform.svelte.js';
	import { APP_VERSION } from '#lib/version.js';

	const first = releases[releases.length - 1];
</script>

<svelte:head>
	<title>Perubahan | FKStudio Tools</title>
	<meta
		name="description"
		content="Riwayat versi FKStudio Tools: fitur yang ditambah, diubah, dan dihapus di web dan aplikasi desktop."
	/>
</svelte:head>

<div class={platform.desktop ? 'page desk' : 'wrap page'}>
	{#if !platform.desktop}
		<nav class="crumb" aria-label="Navigasi">
			<a href={resolve('/')}>Semua tool</a> <span aria-hidden="true">/</span> Perubahan
		</nav>
	{/if}

	<header class="head">
		<div>
			<h1>Perubahan</h1>
			<p class="lead">
				Versi {APP_VERSION}, dirilis {formatDate(latest.date)}. Setiap rilis mencatat apa yang
				ditambah, diubah, dan dihapus, di web maupun di aplikasi desktop.
			</p>
		</div>
		{#if releases.length > 1}
			<p class="span">
				<Chip from={first.version} to={latest.version} tone="utility" size="md" auto />
			</p>
		{/if}
	</header>

	<ul class="legend" aria-label="Arti label">
		{#each TYPE_ORDER as t (t)}
			<li><span class="tag {t}">{TYPE_LABEL[t]}</span> {TYPE_HINT[t]}</li>
		{/each}
	</ul>

	<ol class="releases">
		{#each releases as r, ri (r.version)}
			<li id={versionAnchor(r.version)} class="rel" aria-labelledby="h-{versionAnchor(r.version)}">
				<header>
					<h2 id="h-{versionAnchor(r.version)}">
						Versi {r.version}
						{#if ri === 0}<span class="now">Terbaru</span>{/if}
					</h2>
					<time datetime={r.date}>{formatDate(r.date)}</time>
				</header>
				<p class="title">{r.title}</p>
				<p class="muted sum">{r.summary}</p>

				{#each groupByType(r) as g (g.type)}
					<section class="grp" aria-label="{g.label} di versi {r.version}">
						<h3><span class="tag {g.type}">{g.label}</span></h3>
						<ul>
							{#each g.items as c, i (i)}
								<li>
									<span class="scope">{SCOPE_LABEL[c.scope]}</span>
									<span>{c.text}</span>
								</li>
							{/each}
						</ul>
					</section>
				{/each}
			</li>
		{/each}
	</ol>
</div>

<style>
	.page {
		padding-block: 1.5rem 1rem;
		max-width: 860px;
	}
	.desk {
		max-width: 860px;
		margin: 0 auto;
		padding: clamp(1rem, 3vw, 2rem);
	}
	.crumb {
		margin-bottom: 1.25rem;
		color: var(--muted);
		font-size: 0.92rem;
	}
	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1.5rem;
		flex-wrap: wrap;
	}
	h1 {
		font-size: clamp(2rem, 5vw, 3rem);
		margin-bottom: 0.6rem;
	}
	.lead {
		margin: 0;
		max-width: 52ch;
		color: var(--muted);
		font-size: 1.08rem;
	}
	.span {
		margin: 0.4rem 0 0;
	}
	.legend {
		list-style: none;
		margin: 1.5rem 0 2rem;
		padding: 1rem 1.2rem;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
		gap: 0.7rem 1.5rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-panel);
		font-size: 0.93rem;
	}
	.legend li {
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
	}
	/* Jenis perubahan dibedakan oleh teks dan bentuk garis, tidak hanya oleh warna. */
	.tag {
		flex: none;
		display: inline-block;
		padding: 0.12rem 0.65rem;
		border: 1.5px solid var(--text);
		border-radius: 8px;
		font-size: 0.82rem;
		font-weight: 800;
		color: var(--text);
		background: var(--surface);
	}
	.tag.baru {
		background: var(--sun);
		color: var(--on-sun);
		border-color: var(--sun-edge);
	}
	.tag.diubah {
		background: var(--surface-2);
	}
	.tag.dihapus {
		border-style: dashed;
		color: var(--danger);
		border-color: var(--danger);
	}
	.tag.diperbaiki {
		background: var(--surface);
		border-style: double;
		border-width: 3px;
	}
	.releases {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 1.5rem;
	}
	.rel {
		padding: 1.3rem 1.4rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-panel);
		scroll-margin-top: 5.5rem;
	}
	.rel > header {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
		flex-wrap: wrap;
	}
	h2 {
		font-size: 1.5rem;
		display: flex;
		align-items: center;
		gap: 0.7rem;
		flex-wrap: wrap;
	}
	.now {
		padding: 0.1rem 0.6rem;
		border-radius: 8px;
		background: var(--ink);
		color: var(--on-ink);
		font-size: 0.8rem;
		font-weight: 800;
	}
	time {
		color: var(--muted);
		font-weight: 600;
	}
	.title {
		margin: 0.5rem 0 0.2rem;
		font-weight: 700;
		font-size: 1.08rem;
	}
	.sum {
		margin: 0 0 1rem;
		max-width: 62ch;
	}
	.grp {
		margin-top: 1rem;
	}
	h3 {
		margin-bottom: 0.5rem;
		font-size: 1rem;
	}
	.grp ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.6rem;
	}
	.grp li {
		display: grid;
		grid-template-columns: 8.2rem minmax(0, 1fr);
		gap: 0.75rem;
		align-items: baseline;
	}
	.scope {
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--muted);
	}
	@media (max-width: 560px) {
		.grp li {
			grid-template-columns: 1fr;
			gap: 0.1rem;
		}
	}
</style>
