<script lang="ts">
	import { flip } from 'svelte/animate';
	import { leave, pop, prefersReducedMotion } from '#lib/motion.js';
	import { formatBytes } from '#lib/utils/file.js';

	interface Props {
		files: File[];
		/** Aktifkan tombol naik/turun (untuk gabung PDF, susun gambar). */
		sortable?: boolean;
		disabled?: boolean;
	}
	let { files = $bindable(), sortable = false, disabled = false }: Props = $props();

	function move(i: number, d: number) {
		const j = i + d;
		if (j < 0 || j >= files.length) return;
		[files[i], files[j]] = [files[j], files[i]];
	}
</script>

{#if files.length}
	<ul class="list">
		{#each files as f, i (f)}
			<li
				animate:flip={{ duration: prefersReducedMotion() ? 0 : 300 }}
				in:pop={{ delay: 30 }}
				out:leave
			>
				<span class="muted">{i + 1}.</span>
				<div class="grow">
					<strong class="trunc">{f.name}</strong>
					<small class="muted">{formatBytes(f.size)}</small>
				</div>
				{#if sortable}
					<button
						class="btn sm"
						onclick={() => move(i, -1)}
						disabled={disabled || i === 0}
						aria-label="Naikkan {f.name}"
					>
						↑
					</button>
					<button
						class="btn sm"
						onclick={() => move(i, 1)}
						disabled={disabled || i === files.length - 1}
						aria-label="Turunkan {f.name}"
					>
						↓
					</button>
				{/if}
				<button
					class="btn sm"
					onclick={() => files.splice(i, 1)}
					{disabled}
					aria-label="Hapus {f.name}"
				>
					Hapus
				</button>
			</li>
		{/each}
	</ul>
{/if}
