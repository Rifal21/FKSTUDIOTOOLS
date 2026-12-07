<script lang="ts">
	import { leave, pop } from '#lib/motion.js';
	import { formatBytes } from '#lib/utils/file.js';

	interface Props {
		files: File[];
		disabled?: boolean;
		onremove: (index: number) => void;
		onclear: () => void;
	}
	let { files, disabled = false, onremove, onclear }: Props = $props();
	const total = $derived(files.reduce((n, f) => n + f.size, 0));
</script>

{#if files.length}
	<ul class="list">
		{#each files as f, i (f)}
			<li in:pop out:leave>
				<div class="grow">
					<strong class="trunc">{f.name}</strong>
					<small class="muted">{formatBytes(f.size)}</small>
				</div>
				<button
					class="btn sm"
					{disabled}
					onclick={() => onremove(i)}
					aria-label="Hapus {f.name} dari daftar"
				>
					Hapus
				</button>
			</li>
		{/each}
	</ul>
	<p class="muted sum">
		{files.length} file, {formatBytes(total)}.
		<button class="link" {disabled} onclick={onclear}>Kosongkan daftar</button>
	</p>
{/if}

<style>
	.sum {
		margin: -0.25rem 0 0.75rem;
	}
	.link {
		min-height: 44px;
		padding: 0 0.4rem;
		border: 0;
		background: none;
		color: var(--link);
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}
	.link:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
