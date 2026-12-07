<script lang="ts">
	import type { CategoryId } from '#lib/tools/types.js';

	interface Props {
		from: string;
		to: string;
		tone?: CategoryId;
		size?: 'sm' | 'md' | 'lg' | 'xl';
		/** Nama view transition, agar chip berpindah mulus dari tile ke halaman tool. */
		name?: string;
		/** Jalankan perubahan from → to sekali setelah muncul (dipakai di judul halaman tool). */
		auto?: boolean;
	}
	let { from, to, tone = 'utility', size = 'md', name, auto = false }: Props = $props();
</script>

<!-- Dekoratif: nama tool selalu ada sebagai teks di sebelahnya. -->
<span class="chip {tone} {size}" class:auto style:view-transition-name={name} aria-hidden="true">
	<span class="a">{from}</span><span class="b">{to}</span>
</span>

<style>
	.chip {
		display: inline-grid;
		overflow: hidden;
		flex: none;
		max-width: 100%;
		font-weight: 800;
		letter-spacing: -0.01em;
		line-height: 1;
		white-space: nowrap;
	}
	.a,
	.b {
		grid-area: 1 / 1;
		padding: var(--py) var(--px);
		text-align: center;
		transition: transform 0.5s var(--spring);
	}
	.b {
		transform: translateY(101%);
	}

	/* Disentuh: isi chip berganti, seperti file yang selesai diubah. */
	:global(.swap-host:hover) .chip .a,
	:global(.swap-host:focus-visible) .chip .a {
		transform: translateY(-101%);
	}
	:global(.swap-host:hover) .chip .b,
	:global(.swap-host:focus-visible) .chip .b {
		transform: none;
	}

	.auto .a {
		animation: out 0.55s var(--spring) 0.7s forwards;
	}
	.auto .b {
		animation: into 0.55s var(--spring) 0.7s forwards;
	}
	@keyframes out {
		to {
			transform: translateY(-101%);
		}
	}
	@keyframes into {
		to {
			transform: none;
		}
	}

	.sm {
		font-size: 0.8rem;
		--py: 0.4rem;
		--px: 0.6rem;
		border-radius: 8px;
	}
	.md {
		font-size: 1.05rem;
		--py: 0.5rem;
		--px: 0.85rem;
		border-radius: 11px;
	}
	.lg {
		font-size: 1.6rem;
		--py: 0.6rem;
		--px: 1.05rem;
		border-radius: 15px;
	}
	.xl {
		font-size: clamp(1.5rem, 4vw, 2.2rem);
		--py: 0.7rem;
		--px: 1.2rem;
		border-radius: 18px;
	}

	/* Warna chip mengikuti kategori; teks selalu ≥4.5:1 pada isiannya. */
	.image,
	.data {
		background: var(--ink);
		color: var(--on-ink);
	}
	.pdf {
		background: var(--azure);
		color: var(--on-azure);
	}
	.media {
		background: var(--surface);
		color: var(--text);
	}
	.document {
		background: var(--sky-deep);
		color: var(--text);
	}
	.utility {
		background: var(--surface-2);
		color: var(--text);
		box-shadow: inset 0 0 0 1.5px var(--border-strong);
	}
</style>
