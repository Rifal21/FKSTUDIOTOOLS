<script lang="ts">
	import { resolve } from '$app/paths';
	import { shortVersion } from '#lib/platform.js';
	import { toolsUsingEngine } from '#lib/tools/registry.js';
	import { engineState, loadEngines } from './engines.svelte.js';
</script>

<section class="panel" aria-labelledby="eng-h">
	<header>
		<h2 id="eng-h">Program di komputer ini</h2>
		<button class="btn sm" onclick={() => loadEngines(true)} disabled={engineState.loading}>
			{engineState.loading ? 'Memeriksa…' : 'Periksa ulang'}
		</button>
	</header>
	<p class="muted lead">
		Tool desktop memakai program yang sudah ada di komputermu. Yang belum terpasang membuat tool
		terkait tidak bisa jalan.
	</p>

	{#if engineState.error}
		<p class="err" role="alert">{engineState.error}</p>
	{:else if !engineState.list}
		<p class="muted" role="status">Memeriksa program…</p>
	{:else}
		<ul>
			{#each engineState.list as e (e.id)}
				{@const used = toolsUsingEngine(e.id)}
				<li class:missing={!e.found}>
					<div class="row">
						<strong>{e.name}</strong>
						<span class="state" class:ok={e.found}>
							{e.found ? 'Terpasang' : 'Belum terpasang'}
						</span>
					</div>
					{#if e.found}
						{#if e.version}<small class="muted">{shortVersion(e.version)}</small>{/if}
					{:else}
						<small>Pasang dengan: <code>{e.install}</code></small>
					{/if}
					{#if used.length}
						<small class="muted">
							Dipakai oleh
							{#each used as t, i (t.slug)}<a href={resolve('/tools/[slug]', { slug: t.slug })}>
									{t.name}
								</a>{i < used.length - 1 ? ', ' : '.'}{/each}
						</small>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.panel {
		padding: 1.1rem 1.2rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-panel);
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		flex-wrap: wrap;
	}
	h2 {
		font-size: 1.15rem;
	}
	.lead {
		margin: 0.4rem 0 0.9rem;
		font-size: 0.93rem;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.6rem;
	}
	li {
		display: grid;
		gap: 0.15rem;
		padding: 0.7rem 0.85rem;
		border: 1px solid var(--border);
		border-radius: var(--r-btn);
		background: var(--field);
	}
	li.missing {
		border-color: var(--border-strong);
		border-style: dashed;
	}
	.row {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		align-items: baseline;
	}
	.state {
		font-size: 0.82rem;
		font-weight: 700;
		color: var(--danger);
	}
	.state.ok {
		color: var(--ok);
	}
	small {
		overflow-wrap: anywhere;
	}
	code {
		font-family: var(--mono);
		font-size: 0.85em;
	}
</style>
