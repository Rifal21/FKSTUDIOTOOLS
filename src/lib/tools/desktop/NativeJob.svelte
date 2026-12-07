<script lang="ts">
	import type { Snippet } from 'svelte';
	import { pop } from '#lib/motion.js';
	import {
		baseName,
		invokeNative,
		pickFile,
		pickSavePath,
		swapExtension,
		type Converted
	} from '#lib/platform.js';
	import { formatBytes } from '#lib/utils/file.js';
	import EngineNotice from './EngineNotice.svelte';

	interface Props {
		/** id program di sisi Rust: libreoffice, ghostscript, ... */
		engine: string;
		/** perintah Tauri yang dipanggil, menerima {input, output, ...opsi} */
		command: string;
		extensions: string[];
		pickLabel: string;
		actionLabel: string;
		busyLabel: string;
		/** akhiran nama file hasil, mis. "-kecil" */
		suffix?: string;
		/** opsi tambahan yang ikut dikirim ke perintah */
		options?: () => Record<string, unknown>;
		/** kalimat tambahan setelah selesai, mis. persentase ukuran turun */
		summary?: (r: Converted) => string;
		controls?: Snippet;
	}
	let {
		engine,
		command,
		extensions,
		pickLabel,
		actionLabel,
		busyLabel,
		suffix = '',
		options = () => ({}),
		summary,
		controls
	}: Props = $props();

	let ready = $state(false);
	let input = $state('');
	let busy = $state(false);
	let error = $state('');
	let result = $state<(Converted & { note: string }) | null>(null);

	async function choose() {
		error = '';
		try {
			const picked = await pickFile(extensions, pickLabel);
			if (!picked) return;
			input = picked;
			result = null;
		} catch (e) {
			error = e instanceof Error ? e.message : 'Gagal membuka dialog.';
		}
	}

	async function run() {
		error = '';
		result = null;
		try {
			const output = await pickSavePath(
				swapExtension(baseName(input), 'pdf', suffix),
				'Simpan hasil sebagai'
			);
			if (!output) return;
			busy = true;
			const r = await invokeNative<Converted>(command, { input, output, ...options() });
			result = { ...r, note: summary?.(r) ?? '' };
		} catch (e) {
			error = e instanceof Error ? e.message : 'Proses gagal.';
		} finally {
			busy = false;
		}
	}
</script>

<EngineNotice {engine} bind:ready />

<div class="actions pick">
	<button class="btn" onclick={choose} disabled={busy}>
		{input ? 'Pilih file lain' : pickLabel}
	</button>
	{#if input}
		<span class="grow trunc" title={input}>{baseName(input)}</span>
	{/if}
</div>

{#if input}
	{#if controls}<div class="fields">{@render controls()}</div>{/if}
	<div class="actions">
		<button class="btn primary" onclick={run} disabled={busy || !ready}>
			{busy ? busyLabel : actionLabel}
		</button>
	</div>
{/if}

{#if busy}
	<progress aria-label={busyLabel}></progress>
	<p class="muted" role="status">
		File besar bisa memakan waktu beberapa menit. Jangan tutup aplikasi.
	</p>
{/if}
{#if error}<p class="err" role="alert">{error}</p>{/if}

{#if result}
	<section class="done" in:pop aria-live="polite">
		<h2 class="h">Selesai, file tersimpan</h2>
		<p class="mono path">{result.output}</p>
		<p class="muted">
			{formatBytes(result.bytes_in)} menjadi {formatBytes(result.bytes_out)}. {result.note}
		</p>
	</section>
{/if}

<style>
	.pick {
		margin-block: 1rem;
		align-items: center;
	}
	.done {
		margin-top: 1.25rem;
		padding: 1rem 1.25rem;
		border: 1.5px solid var(--ok);
		border-radius: var(--r-panel);
		background: var(--surface);
	}
	.h {
		font-size: 1.1rem;
		margin-bottom: 0.4rem;
	}
	.path {
		margin: 0 0 0.4rem;
		overflow-wrap: anywhere;
	}
</style>
