<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Copyright from '#lib/components/Copyright.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import { CATEGORY_ICON, iconForTool } from '#lib/icons.js';
	import { categories, tools } from '#lib/tools/registry.js';
	import { APP_VERSION } from '#lib/version.js';

	interface Props {
		/** Dipanggil setelah pengguna memilih tujuan, supaya laci di layar sempit menutup. */
		onnavigate?: () => void;
	}
	let { onnavigate }: Props = $props();

	const NAV_KEY = 'fk-nav-open';

	let query = $state('');
	let input = $state<HTMLInputElement>();
	let stored = $state<Record<string, boolean>>(readStored());

	function readStored(): Record<string, boolean> {
		try {
			const data: unknown = JSON.parse(localStorage.getItem(NAV_KEY) ?? '{}');
			return data && typeof data === 'object' && !Array.isArray(data)
				? (data as Record<string, boolean>)
				: {};
		} catch {
			return {};
		}
	}

	const currentSlug = $derived(page.url.pathname.match(/\/tools\/([a-z0-9-]+)\/?$/)?.[1]);
	const currentCategory = $derived(tools.find((t) => t.slug === currentSlug)?.category);

	const q = $derived(query.trim().toLowerCase());
	const found = $derived(
		q
			? tools.filter((t) =>
					[t.name, t.description, ...t.keywords].some((s) => s.toLowerCase().includes(q))
				)
			: []
	);

	// Kategori tool yang sedang dibuka selalu terbuka, sisanya mengikuti pilihan pengguna.
	const isOpen = (id: string) => stored[id] ?? id === currentCategory;

	function toggle(id: string) {
		stored = { ...stored, [id]: !isOpen(id) };
		try {
			localStorage.setItem(NAV_KEY, JSON.stringify(stored));
		} catch {
			/* penyimpanan diblokir: keadaan lipatan hanya berlaku sesi ini */
		}
	}

	// Tool yang dibuka selalu terlihat di daftar, juga saat daftar kategorinya panjang.
	$effect(() => {
		if (!currentSlug) return;
		void tick().then(() => {
			document.querySelector('.side a[aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
		});
	});

	export function focusSearch() {
		input?.focus();
		input?.select();
	}

	async function openFirst() {
		if (!found.length) return;
		const slug = found[0].slug;
		query = '';
		onnavigate?.();
		await goto(resolve('/tools/[slug]', { slug }));
	}

	function onKey(e: KeyboardEvent) {
		if (e.key === 'Escape' && query) {
			e.stopPropagation();
			query = '';
		} else if (e.key === 'Enter') {
			e.preventDefault();
			void openFirst();
		}
	}

	const atHome = $derived(page.url.pathname === resolve('/') || page.url.pathname === '/');
	const atRelease = $derived(page.url.pathname.replace(/\/$/, '').endsWith('/rilis'));
</script>

<aside class="side" aria-label="Navigasi aplikasi">
	<div class="head">
		<a
			class="brand"
			href={resolve('/')}
			onclick={() => onnavigate?.()}
			aria-label="FKStudio Tools, beranda"
		>
			<span class="fk">FKStudio</span><span class="tools">Tools</span>
		</a>
		<ThemeToggle />
	</div>

	<div class="find">
		<label class="visually-hidden" for="nav-cari">Cari tool</label>
		<input
			id="nav-cari"
			bind:this={input}
			bind:value={query}
			type="search"
			placeholder="Cari tool"
			autocomplete="off"
			onkeydown={onKey}
		/>
		<kbd aria-hidden="true">Ctrl K</kbd>
	</div>

	<nav class="menu" aria-label="Daftar tool">
		<a
			class="item home"
			href={resolve('/')}
			aria-current={atHome ? 'page' : undefined}
			onclick={() => onnavigate?.()}
		>
			<span class="ico"><Icon name="home" size={20} /></span>
			<span class="name">Beranda</span>
		</a>

		{#if q}
			<p class="count" role="status">
				{found.length ? `${found.length} tool cocok` : `Tidak ada tool untuk "${query}"`}
			</p>
			<ul class="entries">
				{#each found as t (t.slug)}
					<li>
						<a
							class="item"
							href={resolve('/tools/[slug]', { slug: t.slug })}
							title={t.name}
							aria-current={currentSlug === t.slug ? 'page' : undefined}
							onclick={() => {
								query = '';
								onnavigate?.();
							}}
						>
							<span class="ico"><Icon name={iconForTool(t.slug, t.category)} size={20} /></span>
							<span class="name">{t.name}</span>
						</a>
					</li>
				{/each}
			</ul>
		{:else}
			{#each categories as c (c.id)}
				{@const list = tools.filter((t) => t.category === c.id)}
				{#if list.length}
					<section class="group">
						<h2>
							<button
								class="gh"
								aria-expanded={isOpen(c.id)}
								aria-controls="grp-{c.id}"
								onclick={() => toggle(c.id)}
							>
								<svg
									viewBox="0 0 12 12"
									width="12"
									height="12"
									aria-hidden="true"
									class:open={isOpen(c.id)}
								>
									<path
										d="M4 2l4 4-4 4"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
									/>
								</svg>
								<span class="ico cat"><Icon name={CATEGORY_ICON[c.id]} size={20} /></span>
								<span class="gn">{c.name}</span>
								<span class="n">{list.length}</span>
							</button>
						</h2>
						{#if isOpen(c.id)}
							<ul class="entries" id="grp-{c.id}">
								{#each list as t (t.slug)}
									<li>
										<a
											class="item"
											href={resolve('/tools/[slug]', { slug: t.slug })}
											title={t.name}
											aria-current={currentSlug === t.slug ? 'page' : undefined}
											onclick={() => onnavigate?.()}
										>
											<span class="ico">
												<Icon name={iconForTool(t.slug, t.category)} size={20} />
											</span>
											<span class="name">{t.name}</span>
										</a>
									</li>
								{/each}
							</ul>
						{/if}
					</section>
				{/if}
			{/each}
		{/if}
	</nav>

	<div class="foot">
		<a
			class="item"
			href={resolve('/rilis')}
			aria-current={atRelease ? 'page' : undefined}
			onclick={() => onnavigate?.()}
		>
			<span class="ico"><Icon name="list" size={20} /></span>
			<span class="name">Perubahan</span>
			<span class="ver">Versi {APP_VERSION}</span>
		</a>
		<div class="copyright"><Copyright /></div>
	</div>
</aside>

<style>
	.side {
		display: flex;
		flex-direction: column;
		min-height: 0;
		height: 100%;
		background: var(--surface);
		border-right: 1px solid var(--border);
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 0.75rem 0.85rem 0.5rem 1rem;
	}
	.brand {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		gap: 0.3rem;
		font-weight: 800;
		font-size: 1.2rem;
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
	.find {
		position: relative;
		padding: 0 0.85rem 0.6rem;
	}
	.find input {
		width: 100%;
		padding-right: 4.2rem;
	}
	kbd {
		position: absolute;
		right: 1.35rem;
		top: 50%;
		transform: translateY(-62%);
		padding: 0.1rem 0.4rem;
		border: 1px solid var(--border-strong);
		border-radius: 6px;
		font: 600 0.72rem var(--font);
		color: var(--muted);
		pointer-events: none;
	}
	.find input:focus ~ kbd {
		display: none;
	}
	.menu {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		padding: 0.25rem 0.6rem 0.75rem;
	}
	.group {
		margin-top: 0.35rem;
	}
	.group h2 {
		font-size: inherit;
		margin: 0;
	}
	.gh {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
		min-height: 40px;
		padding: 0 0.6rem;
		border: 0;
		border-radius: var(--r-btn);
		background: none;
		color: var(--text);
		font: 800 0.92rem var(--font);
		text-align: left;
		cursor: pointer;
	}
	.gh:hover {
		background: var(--surface-2);
	}
	.gh svg {
		transition: transform 0.2s var(--ease);
	}
	.gh svg.open {
		transform: rotate(90deg);
	}
	.gn {
		flex: 1;
	}
	.n {
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--muted);
	}
	.entries {
		list-style: none;
		margin: 0.1rem 0 0.4rem;
		padding: 0;
	}
	.item {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 44px;
		padding: 0 0.6rem;
		border-radius: var(--r-btn);
		color: var(--text);
		font-weight: 600;
		font-size: 0.95rem;
		text-decoration: none;
	}
	.item:hover {
		background: var(--surface-2);
	}
	/* Terpilih: blok ink dengan tepi kuning, supaya tetap jelas di tema gelap saat ink hampir sama dengan latar. */
	.item[aria-current='page'] {
		background: var(--ink);
		color: var(--on-ink);
		box-shadow: inset 0 0 0 1.5px var(--sun);
		font-weight: 800;
	}
	.ico {
		flex: none;
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 9px;
		background: var(--surface-2);
	}
	.ico.cat {
		background: none;
		width: 24px;
	}
	.item[aria-current='page'] .ico {
		background: none;
	}
	.copyright {
		padding: 0.35rem 0.6rem 0;
	}
	.name {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.home {
		font-weight: 800;
	}
	.count {
		margin: 0.4rem 0.6rem;
		font-size: 0.9rem;
		color: var(--muted);
	}
	.foot {
		padding: 0.5rem 0.6rem 0.75rem;
		border-top: 1px solid var(--border);
	}
	.ver {
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--muted);
	}
	.item[aria-current='page'] .ver {
		color: inherit;
	}
</style>
