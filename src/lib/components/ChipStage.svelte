<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from '#lib/motion.js';

	// Hanya konversi yang benar-benar tersedia di aplikasi ini.
	const pairs = [
		['.png', '.webp', 'PNG ke WebP'],
		['.pdf', '.png', 'Halaman PDF ke gambar'],
		['.mp4', '.gif', 'Video ke GIF'],
		['.csv', '.xlsx', 'CSV ke Excel'],
		['.srt', '.vtt', 'Subtitle SRT ke VTT'],
		['.mp4', '.mp3', 'Suara dari video'],
		['.md', '.html', 'Markdown ke HTML'],
		['.jpg', '.pdf', 'Foto ke PDF']
	] as const;

	const MAX_AUTO = 6; // setelah ini berhenti sendiri; selanjutnya pengguna yang mengendalikan

	let i = $state(0);
	let auto = 0;
	let host: HTMLElement;
	let visible = true;

	const pair = $derived(pairs[i]);
	const next = () => (i = (i + 1) % pairs.length);

	onMount(() => {
		if (prefersReducedMotion()) return;
		const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
		io.observe(host);
		const id = setInterval(() => {
			if (document.hidden || !visible) return;
			if (auto >= MAX_AUTO) return clearInterval(id);
			auto++;
			next();
		}, 3200);
		return () => {
			clearInterval(id);
			io.disconnect();
		};
	});
</script>

<button
	class="stage"
	bind:this={host}
	onclick={() => {
		auto = MAX_AUTO;
		next();
	}}
	aria-label="Contoh konversi: {pair[2]}. Tekan untuk melihat contoh lain."
>
	<span class="disc" aria-hidden="true"></span>
	{#key i}
		<span class="row" aria-hidden="true">
			<span class="c from">{pair[0]}</span>
			<span class="track"><span class="dot"></span></span>
			<span class="c to">{pair[1]}</span>
		</span>
		<span class="cap" aria-hidden="true">{pair[2]}</span>
	{/key}
</button>

<style>
	.stage {
		position: relative;
		display: block;
		width: 100%;
		max-width: 480px;
		aspect-ratio: 1;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		color: var(--ink);
		-webkit-tap-highlight-color: transparent;
	}
	.stage:focus-visible {
		border-radius: 50%;
	}
	.disc {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background: var(--sun);
		animation: sunrise 1.15s var(--spring) 0.1s both;
	}
	.row {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.2rem;
		padding-bottom: 6%;
	}
	.c {
		display: block;
		font-size: clamp(1.15rem, 3.6vw, 2.1rem);
		font-weight: 800;
		letter-spacing: -0.02em;
		line-height: 1;
		padding: 0.6em 0.9em;
		border-radius: 0.5em;
	}
	.from {
		background: var(--ink);
		color: var(--on-ink);
		animation: land 0.65s var(--spring) both;
	}
	.to {
		background: var(--azure);
		color: var(--on-azure);
		animation: land 0.65s var(--spring) 0.55s both;
	}
	.track {
		position: relative;
		width: clamp(34px, 8vw, 70px);
		height: 10px;
		margin-inline: 0.4rem;
		border-radius: 6px;
		background: var(--ink);
	}
	.dot {
		position: absolute;
		top: 50%;
		left: 0;
		width: 1rem;
		height: 1rem;
		margin-top: -0.5rem;
		border-radius: 50%;
		background: var(--sun);
		box-shadow: 0 0 0 2px var(--ink);
		animation: rush 0.8s var(--ease) 0.3s both;
	}
	.cap {
		position: absolute;
		inset-inline: 0;
		bottom: 17%;
		text-align: center;
		font-weight: 800;
		font-size: clamp(0.9rem, 2.4vw, 1.1rem);
		animation: fade-in 0.4s ease 0.9s both;
	}
</style>
