<script lang="ts">
	import { onMount } from 'svelte';
	import { reveal } from '#lib/actions/reveal.js';
	import ChipStage from '#lib/components/ChipStage.svelte';
	import SmartDrop from '#lib/components/SmartDrop.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ToolTile from '#lib/components/ToolTile.svelte';
	import { CATEGORY_ICON } from '#lib/icons.js';
	import { categories, tools } from '#lib/tools/registry.js';

	let query = $state('');
	let active = $state<string>(categories[0].id);

	const q = $derived(query.trim().toLowerCase());
	const matches = (t: (typeof tools)[number]) =>
		!q || [t.name, t.description, ...t.keywords].some((s) => s.toLowerCase().includes(q));
	const visible = $derived(tools.filter(matches));
	const groups = $derived(
		categories
			.map((c) => ({ ...c, list: visible.filter((t) => t.category === c.id) }))
			.filter((g) => g.list.length)
	);

	// Penanda kategori aktif di rel samping mengikuti bagian yang sedang dibaca.
	onMount(() => {
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) if (e.isIntersecting) active = e.target.id.replace('cat-', '');
			},
			{ rootMargin: '-25% 0px -65% 0px' }
		);
		const watch = () => document.querySelectorAll('.cat').forEach((el) => io.observe(el));
		watch();
		return () => io.disconnect();
	});

	const words = [
		['Ubah', 'file', 'di', 'browser,'],
		['tanpa', 'mengunggahnya.']
	];
</script>

<svelte:head>
	<title>FKStudio Tools: konverter file langsung di browser</title>
	<meta
		name="description"
		content="Konversi gambar, PDF, audio, video, dan data langsung di browser. File tidak diunggah ke server mana pun."
	/>
</svelte:head>

<section class="hero">
	<div class="wrap hero-grid">
		<div class="copy">
			<h1>
				{#each words as line, l (l)}
					<span class="line">
						{#each line as w, k (k)}
							<span class="w"><span style:--i={l * 4 + k}>{w}</span></span>
						{/each}
					</span>
				{/each}
			</h1>
			<p class="lede">
				PDF, gambar, audio, video, dan data diproses di perangkatmu. Tanpa akun, tanpa antrean
				unggah.
			</p>
			<SmartDrop />
		</div>
		<div class="art">
			<ChipStage />
		</div>
	</div>
</section>

<section id="direktori" class="wrap dir">
	<div class="dir-head">
		<h2>Semua tool</h2>
		<label class="search">
			<span class="visually-hidden">Cari tool</span>
			<input type="search" bind:value={query} placeholder="Cari: pdf, mp3, qr, json…" />
		</label>
	</div>

	{#if q && !groups.length}
		<p class="empty" role="status">
			Tidak ada tool yang cocok dengan "{query}". Coba kata lain, misalnya nama format seperti pdf
			atau mp3.
		</p>
	{/if}

	<div class="dir-body">
		<nav class="rail" aria-label="Kategori">
			{#each groups as g (g.id)}
				<a href="#cat-{g.id}" aria-current={active === g.id ? 'true' : undefined}>
					<Icon name={CATEGORY_ICON[g.id]} size={20} /><span class="nm">{g.name}</span><span
						class="n"
					>
						{g.list.length}
					</span>
				</a>
			{/each}
		</nav>

		<div class="cats">
			{#each groups as g (g.id)}
				<section id="cat-{g.id}" class="cat" use:reveal data-reveal aria-labelledby="h-{g.id}">
					<header>
						<h3 id="h-{g.id}">{g.name}</h3>
						<p class="muted">{g.blurb}</p>
					</header>
					<ul class="tiles {g.layout}">
						{#each g.list as t, i (t.slug)}
							<li><ToolTile tool={t} layout={g.layout} index={i} /></li>
						{/each}
					</ul>
				</section>
			{/each}
		</div>
	</div>
</section>

<section id="privasi" class="privacy">
	<div class="wrap privacy-grid">
		<div>
			<h2>File-mu tidak pernah meninggalkan perangkat.</h2>
			<p>
				Semua konversi berjalan di browser kamu. Situs ini hanya menyajikan halaman dan kode, bukan
				menerima file-mu.
			</p>
		</div>
		<div>
			<h3>Buktikan sendiri</h3>
			<ol>
				<li>Tekan F12, lalu buka tab Network.</li>
				<li>Konversi file apa saja di tool mana pun.</li>
				<li>Periksa daftar permintaan: tidak ada file yang dikirim keluar.</li>
			</ol>
			<p class="note">
				Satu pengecualian: tool OCR mengunduh data bahasa (bukan gambarmu) dari CDN saat pertama
				kali dipakai.
			</p>
		</div>
	</div>
</section>

<style>
	/* ---------- Hero ---------- */
	.hero {
		padding-block: clamp(1.5rem, 5vw, 4rem) clamp(2.5rem, 6vw, 4.5rem);
		overflow: clip;
	}
	.hero-grid {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
		gap: clamp(1.5rem, 4vw, 4rem);
		align-items: center;
	}
	h1 {
		font-size: clamp(2.3rem, 5.2vw, 4.2rem);
		line-height: 1;
		letter-spacing: -0.04em;
		margin-bottom: 1.2rem;
	}
	.line {
		display: block;
	}
	.w {
		display: inline-block;
		overflow: hidden;
		padding-bottom: 0.14em;
		margin: 0 0.24em -0.14em 0;
		vertical-align: top;
	}
	.w > span {
		display: inline-block;
		animation: rise 0.85s var(--ease) both;
		animation-delay: calc(0.25s + var(--i) * 0.075s);
	}
	.lede {
		max-width: 44ch;
		font-size: clamp(1.05rem, 1.6vw, 1.25rem);
		color: var(--muted);
		margin-bottom: 1.75rem;
		animation: fade-in 0.6s ease 0.7s both;
	}
	.art {
		display: grid;
		place-items: center;
	}
	@media (max-width: 900px) {
		.hero-grid {
			grid-template-columns: 1fr;
		}
		.art {
			order: 2;
		}
		.art :global(.stage) {
			max-width: 300px;
		}
	}

	/* ---------- Direktori ---------- */
	.dir {
		padding-block: 1rem 3rem;
	}
	.dir-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem 2rem;
		flex-wrap: wrap;
		margin-bottom: 1.75rem;
	}
	.dir-head h2 {
		font-size: clamp(1.7rem, 3.6vw, 2.4rem);
	}
	.search {
		flex: 1 1 280px;
		max-width: 420px;
	}
	.empty {
		padding: 1.5rem;
		border-radius: var(--r-panel);
		background: var(--surface);
		border: 1.5px dashed var(--border-strong);
		font-weight: 600;
	}
	.dir-body {
		display: grid;
		grid-template-columns: 200px minmax(0, 1fr);
		gap: 2.5rem;
		align-items: start;
	}
	.rail {
		position: sticky;
		top: 6rem;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.rail a {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 44px;
		padding: 0 0.9rem;
		border-radius: var(--r-btn);
		color: var(--text);
		font-weight: 700;
		text-decoration: none;
		transition:
			background-color 0.25s,
			color 0.25s,
			transform 0.3s var(--spring);
	}
	.rail a:hover {
		background: var(--surface-2);
	}
	.rail a[aria-current='true'] {
		background: var(--ink);
		color: var(--on-ink);
		transform: translateX(6px);
	}
	.nm {
		flex: 1;
	}
	.n {
		font-size: 0.85rem;
		font-weight: 600;
		opacity: 0.8;
	}
	.cats {
		display: flex;
		flex-direction: column;
		gap: 3.5rem;
	}
	.cat header {
		margin-bottom: 1.1rem;
	}
	.cat h3 {
		font-size: clamp(1.4rem, 2.6vw, 1.8rem);
	}
	.cat header p {
		margin: 0.25rem 0 0;
	}

	/* Susunan tile berbeda tiap kategori mengikuti jumlah dan sifat isinya. */
	.tiles {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.85rem;
	}
	.tiles.feature,
	.tiles.blocks {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.tiles.grid {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	/* Jumlah ganjil: ubin terakhir melebar supaya tidak ada lubang di kanan. */
	.tiles.feature li:last-child:nth-child(odd),
	.tiles.blocks li:last-child:nth-child(odd) {
		grid-column: 1 / -1;
	}
	/* Baris panjang: dua kolom bila lebar cukup, supaya kategori berisi belasan tool tidak memanjang. */
	.tiles.rows {
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 370px), 1fr));
		gap: 0.6rem;
	}
	.tiles.compact {
		grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
		gap: 0.6rem;
	}
	.cats :global(.tile) {
		height: 100%;
	}

	@media (max-width: 1000px) {
		.dir-body {
			grid-template-columns: 1fr;
			gap: 1.5rem;
		}
		.rail {
			position: static;
			flex-direction: row;
			overflow-x: auto;
			padding-bottom: 0.4rem;
			scroll-snap-type: x proximity;
		}
		.rail a {
			flex: none;
			gap: 0.6rem;
			border: 1.5px solid var(--border-strong);
			scroll-snap-align: start;
		}
		.rail a[aria-current='true'] {
			transform: none;
		}
		.tiles.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 620px) {
		.tiles.feature,
		.tiles.blocks,
		.tiles.grid {
			grid-template-columns: 1fr;
		}
	}

	/* ---------- Privasi ---------- */
	.privacy {
		margin-top: 1rem;
		padding-block: clamp(3rem, 7vw, 5.5rem);
		background: var(--band-bg);
		color: var(--band-fg);
	}
	.privacy-grid {
		display: grid;
		grid-template-columns: 1.1fr 0.9fr;
		gap: clamp(2rem, 5vw, 5rem);
		align-items: start;
	}
	.privacy h2 {
		font-size: clamp(1.9rem, 4.4vw, 3.2rem);
		max-width: 16ch;
		margin-bottom: 1rem;
	}
	.privacy p {
		max-width: 46ch;
		font-size: 1.1rem;
	}
	.privacy h3 {
		font-size: 1.15rem;
		margin-bottom: 0.9rem;
	}
	.privacy ol {
		list-style: none;
		counter-reset: step;
		margin: 0 0 1.25rem;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.privacy li {
		counter-increment: step;
		display: flex;
		gap: 0.85rem;
		align-items: baseline;
	}
	.privacy li::before {
		content: counter(step);
		flex: none;
		display: grid;
		place-items: center;
		width: 1.9rem;
		height: 1.9rem;
		border-radius: 9px;
		background: var(--sun);
		color: var(--ink);
		font-weight: 800;
		font-size: 0.95rem;
	}
	.note {
		font-size: 0.95rem !important;
		color: var(--band-muted);
	}
	@media (max-width: 800px) {
		.privacy-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
