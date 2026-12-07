<script lang="ts">
	import { resolve } from '$app/paths';
	import { pop } from '#lib/motion.js';
	import { clearPending, setPending } from '#lib/pending.js';
	import { platform } from '#lib/platform.svelte.js';
	import { desktopToolsForFiles, toolsForFiles } from '#lib/tools/registry.js';
	import { formatBytes } from '#lib/utils/file.js';
	import Chip from './Chip.svelte';

	let files = $state.raw<File[]>([]);
	let over = $state(false);
	let input = $state<HTMLInputElement>();

	const matches = $derived(toolsForFiles(files));
	const desktopMatches = $derived(desktopToolsForFiles(files));
	const total = $derived(files.reduce((n, f) => n + f.size, 0));
	const extOf = (f: File) =>
		f.name.includes('.') ? '.' + f.name.split('.').pop() : f.type || 'file ini';

	function take(list: FileList | null) {
		if (!list?.length) return;
		files = Array.from(list);
		if (input) input.value = '';
	}
	function reset() {
		files = [];
		clearPending();
	}
</script>

{#if !files.length}
	<label
		class="drop"
		class:over
		ondragover={(e) => {
			e.preventDefault();
			over = true;
		}}
		ondragleave={() => (over = false)}
		ondrop={(e) => {
			e.preventDefault();
			over = false;
			take(e.dataTransfer?.files ?? null);
		}}
	>
		<input
			bind:this={input}
			class="visually-hidden"
			type="file"
			multiple
			onchange={(e) => take(e.currentTarget.files)}
		/>
		<svg
			viewBox="0 0 48 48"
			width="46"
			height="46"
			fill="none"
			stroke="currentColor"
			stroke-width="3"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d="M8 30v6a4 4 0 0 0 4 4h24a4 4 0 0 0 4-4v-6" />
			<g class="arrow">
				<path d="M24 8v22" />
				<path d="M15 21l9 9 9-9" />
			</g>
		</svg>
		<span class="txt">
			<strong>{over ? 'Lepaskan di sini' : 'Jatuhkan file di sini'}</strong>
			<span>atau klik untuk memilih. Aplikasi menunjukkan tool yang cocok.</span>
		</span>
	</label>
{:else}
	<div class="found" in:pop>
		<div class="head">
			<p class="what">
				<strong class="trunc">
					{files.length === 1 ? files[0].name : `${files.length} file dipilih`}
				</strong>
				<span class="muted">{formatBytes(total)}</span>
			</p>
			<button class="btn sm" onclick={reset}>Pilih file lain</button>
		</div>
		{#if matches.length}
			<h2 class="q">Mau diapakan?</h2>
			<ul class="opts">
				{#each matches as t, i (t.slug)}
					<li in:pop={{ delay: 60 + i * 55 }}>
						<a
							class="opt swap-host"
							href={resolve('/tools/[slug]', { slug: t.slug })}
							onclick={() => setPending(files)}
						>
							<Chip from={t.glyph[0]} to={t.glyph[1]} tone={t.category} size="sm" />
							<span>{t.name}</span>
						</a>
					</li>
				{/each}
			</ul>
		{:else if !desktopMatches.length}
			<p class="none" role="status">
				Belum ada tool untuk file {files.length === 1 ? extOf(files[0]) : 'campuran seperti ini'}.
				Coba satu jenis file saja, atau
				<a href="#direktori">lihat semua tool</a>.
			</p>
		{/if}
		{#if desktopMatches.length}
			<p class="desk" role="status">
				{#if platform.desktop}
					Di aplikasi ini juga tersedia:
					{#each desktopMatches as t, i (t.slug)}
						<a href={resolve('/tools/[slug]', { slug: t.slug })}>{t.name}</a>{i <
						desktopMatches.length - 1
							? ', '
							: '.'}
					{/each}
					Buka toolnya, lalu pilih file itu lagi lewat dialog.
				{:else}
					Di aplikasi desktop tersedia juga: {desktopMatches.map((t) => t.name).join(', ')}.
				{/if}
			</p>
		{/if}
	</div>
{/if}

<style>
	.desk {
		margin: 0.85rem 0 0;
		font-size: 0.95rem;
	}
	.drop {
		display: flex;
		align-items: center;
		gap: 1.1rem;
		padding: 1.5rem 1.6rem;
		border: 2.5px dashed var(--border-strong);
		border-radius: var(--r-hero);
		background: var(--surface);
		color: var(--text);
		cursor: pointer;
		transition:
			transform 0.35s var(--spring),
			border-color 0.2s,
			background-color 0.2s;
		animation: stamp 0.7s var(--spring) 0.75s both;
	}
	svg {
		flex: none;
		color: var(--link);
	}
	.arrow {
		transition: transform 0.35s var(--spring);
	}
	.txt {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	strong {
		font-size: 1.2rem;
		font-weight: 800;
		letter-spacing: -0.01em;
	}
	.txt > span {
		color: var(--muted);
		font-size: 0.95rem;
	}
	.drop:hover,
	.drop:focus-within {
		border-color: var(--azure);
		background: var(--surface-2);
		transform: translateY(-2px);
	}
	.drop:hover .arrow,
	.drop:focus-within .arrow {
		transform: translateY(3px);
	}
	.drop.over {
		border-style: solid;
		border-color: var(--azure);
		background: var(--surface-2);
		transform: scale(1.02);
	}
	.drop.over .arrow {
		animation: bump 0.7s var(--ease) infinite;
	}
	@keyframes bump {
		50% {
			transform: translateY(7px);
		}
	}

	.found {
		padding: 1.2rem 1.3rem 1.3rem;
		background: var(--surface);
		border: 2px solid var(--azure);
		border-radius: var(--r-hero);
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		flex-wrap: wrap;
	}
	.what {
		display: flex;
		flex-direction: column;
		min-width: 0;
		margin: 0;
	}
	.q {
		font-size: 1.05rem;
		margin: 1rem 0 0.6rem;
	}
	.opts {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.opt {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 48px;
		padding: 0.3rem 1rem 0.3rem 0.4rem;
		border-radius: var(--r-btn);
		border: 1.5px solid var(--border-strong);
		background: var(--surface);
		color: var(--text);
		font-weight: 700;
		text-decoration: none;
		transition:
			transform 0.25s var(--spring),
			border-color 0.2s,
			background-color 0.2s;
	}
	.opt:hover {
		border-color: var(--azure);
		background: var(--surface-2);
		transform: translateY(-2px);
	}
	.none {
		margin: 1rem 0 0;
		font-weight: 600;
	}

	@media (max-width: 520px) {
		.drop {
			padding: 1.2rem;
		}
	}
</style>
