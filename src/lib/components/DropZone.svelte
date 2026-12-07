<script lang="ts">
	import { onMount } from 'svelte';
	import { takePending } from '#lib/pending.js';

	interface Props {
		accept: string;
		multiple?: boolean;
		label?: string;
		onfiles: (files: File[]) => void;
	}
	let { accept, multiple = true, label = 'Pilih file', onfiles }: Props = $props();

	let over = $state(false);
	let input: HTMLInputElement;

	function emit(list: FileList | null) {
		if (!list?.length) return;
		onfiles(Array.from(list));
		input.value = '';
	}

	// File yang dijatuhkan di beranda langsung terbuka di sini.
	onMount(() => {
		const files = takePending(accept);
		if (files.length) onfiles(multiple ? files : files.slice(0, 1));
	});
</script>

<label
	class="zone"
	class:over
	ondragover={(e) => {
		e.preventDefault();
		over = true;
	}}
	ondragleave={() => (over = false)}
	ondrop={(e) => {
		e.preventDefault();
		over = false;
		emit(e.dataTransfer?.files ?? null);
	}}
>
	<input
		bind:this={input}
		class="visually-hidden"
		type="file"
		{accept}
		{multiple}
		onchange={(e) => emit(e.currentTarget.files)}
	/>
	<svg
		viewBox="0 0 48 48"
		width="44"
		height="44"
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
	<strong>{over ? 'Lepaskan untuk menambahkan' : label}</strong>
	<span>atau seret dan lepas ke sini</span>
</label>

<style>
	.zone {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.2rem;
		padding: 2.2rem 1rem;
		border: 2.5px dashed var(--border-strong);
		border-radius: var(--r-panel);
		background: var(--field);
		color: var(--text);
		cursor: pointer;
		text-align: center;
		transition:
			transform 0.3s var(--spring),
			border-color 0.2s,
			background-color 0.2s;
	}
	svg {
		color: var(--link);
		margin-bottom: 0.3rem;
	}
	.arrow {
		transition: transform 0.35s var(--spring);
	}
	.zone:hover,
	.zone:focus-within {
		border-color: var(--azure);
		background: var(--surface-2);
	}
	.zone:hover .arrow,
	.zone:focus-within .arrow {
		transform: translateY(3px);
	}
	.zone.over {
		border-style: solid;
		border-color: var(--azure);
		background: var(--surface-2);
		transform: scale(1.015);
	}
	.zone.over .arrow {
		animation: bump 0.7s var(--ease) infinite;
	}
	@keyframes bump {
		50% {
			transform: translateY(6px);
		}
	}
	strong {
		font-size: 1.1rem;
		font-weight: 800;
	}
	span {
		color: var(--muted);
		font-size: 0.9rem;
	}
</style>
