<script lang="ts">
	import { onMount } from 'svelte';

	let dark = $state(false);

	onMount(() => {
		dark = document.documentElement.dataset.theme === 'dark';
	});

	function toggle() {
		dark = !dark;
		const t = dark ? 'dark' : 'light';
		document.documentElement.dataset.theme = t;
		try {
			localStorage.setItem('fk-theme', t);
		} catch {
			/* penyimpanan diblokir: tema tetap berlaku untuk sesi ini */
		}
	}
</script>

<button class="tg" aria-pressed={dark} onclick={toggle}>
	<span class="visually-hidden">Mode gelap</span>
	<svg
		viewBox="0 0 24 24"
		width="22"
		height="22"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		aria-hidden="true"
	>
		<g class="sun">
			<circle cx="12" cy="12" r="4" />
			<path
				d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
			/>
		</g>
		<path class="moon" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
	</svg>
</button>

<style>
	.tg {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: var(--r-btn);
		border: 1.5px solid var(--border-strong);
		background: var(--surface);
		color: var(--text);
		cursor: pointer;
		transition:
			transform 0.2s var(--spring),
			background-color 0.2s;
	}
	.tg:hover {
		background: var(--surface-2);
		transform: rotate(-12deg);
	}
	.tg:active {
		transform: scale(0.92);
	}
	svg {
		grid-area: 1 / 1;
		overflow: visible;
	}
	.sun,
	.moon {
		transform-origin: 12px 12px;
		transition:
			transform 0.55s var(--spring),
			opacity 0.3s;
	}
	/* Terang: matahari tampil. Gelap: bulan menggantikan sambil berputar. */
	.moon {
		transform: rotate(-90deg) scale(0);
		opacity: 0;
	}
	:global(:root[data-theme='dark']) .sun {
		transform: rotate(90deg) scale(0);
		opacity: 0;
	}
	:global(:root[data-theme='dark']) .moon {
		transform: none;
		opacity: 1;
	}
</style>
