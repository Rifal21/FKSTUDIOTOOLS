<script lang="ts">
	import { onDestroy, type Snippet } from 'svelte';
	import { pop } from '#lib/motion.js';
	import {
		CANCELLED,
		baseName,
		cancelJob,
		describeResult,
		dirName,
		invokeNative,
		joinPath,
		newJobId,
		onProgress,
		pickFiles,
		pickFolder,
		pickSavePath,
		swapExtension,
		type JobResult
	} from '#lib/platform.js';
	import { formatBytes } from '#lib/utils/file.js';
	import EngineNotice from './EngineNotice.svelte';

	type Opt<T> = T | ((inputs: string[]) => T);

	interface Props {
		/** id program di sisi Rust yang harus ada: libreoffice, ghostscript, ... */
		engines: string[];
		/** perintah Tauri yang dipanggil */
		command: string;
		extensions: string[];
		/** boleh memilih banyak file (mode batch) */
		multiple?: boolean;
		/** save: satu file hasil lewat dialog simpan. folder: hasil ditulis ke folder pilihan. */
		output: 'save' | 'folder';
		/** ekstensi file hasil untuk output save */
		saveExt?: Opt<string>;
		/** akhiran nama file hasil, mis. "-kecil" */
		suffix?: Opt<string>;
		pickLabel: string;
		actionLabel: string;
		busyLabel: string;
		/** satuan untuk ringkasan hasil, mis. "gambar" */
		noun?: string;
		/** opsi tambahan yang ikut dikirim ke perintah */
		options?: (inputs: string[]) => Record<string, unknown>;
		/** false = tombol proses terkunci (mis. kata sandi belum diisi) */
		canRun?: (inputs: string[]) => boolean;
		/** kalimat tambahan setelah selesai */
		summary?: (r: JobResult) => string;
		/** dipanggil setelah proses berhasil, mis. untuk menghapus kata sandi dari memori */
		onDone?: () => void;
		controls?: Snippet<[string[]]>;
	}
	let {
		engines,
		command,
		extensions,
		multiple = false,
		output,
		saveExt = 'pdf',
		suffix = '',
		pickLabel,
		actionLabel,
		busyLabel,
		noun = 'file',
		options = () => ({}),
		canRun = () => true,
		summary,
		onDone,
		controls
	}: Props = $props();

	const val = <T,>(v: Opt<T>, inputs: string[]): T =>
		typeof v === 'function' ? (v as (i: string[]) => T)(inputs) : v;

	let ready = $state(false);
	let inputs = $state.raw<string[]>([]);
	let busy = $state(false);
	let percent = $state<number | null>(null);
	let jobId = '';
	let stopListening: (() => void) | undefined;
	let error = $state('');
	let notice = $state('');
	let result = $state.raw<JobResult | null>(null);
	let resultNote = $state('');

	onDestroy(() => stopListening?.());

	async function choose() {
		error = notice = '';
		try {
			const picked = await pickFiles(extensions, pickLabel, multiple);
			if (!picked.length) return;
			inputs = picked;
			result = null;
		} catch (e) {
			error = e instanceof Error ? e.message : 'Gagal membuka dialog.';
		}
	}

	async function run() {
		error = notice = '';
		result = null;
		try {
			let target: string | null;
			if (output === 'save') {
				const ext = val(saveExt, inputs);
				const name = swapExtension(baseName(inputs[0]), ext, val(suffix, inputs));
				target = await pickSavePath(
					joinPath(dirName(inputs[0]), name),
					ext,
					'Simpan hasil sebagai'
				);
			} else {
				target = await pickFolder('Pilih folder tujuan');
			}
			if (!target) return;

			busy = true;
			percent = null;
			jobId = newJobId();
			stopListening = await onProgress(jobId, (p) => (percent = p));
			const args = {
				...(multiple ? { inputs } : { input: inputs[0] }),
				...(output === 'save' ? { output: target } : { outDir: target }),
				...options(inputs),
				jobId
			};
			const r = await invokeNative<JobResult>(command, args);
			result = r;
			resultNote = summary?.(r) ?? '';
			if (r.outputs.length) onDone?.();
		} catch (e) {
			const message = e instanceof Error ? e.message : 'Proses gagal.';
			if (message === CANCELLED) {
				notice = multiple
					? 'Proses dibatalkan. File yang sudah selesai tetap ada di folder tujuan.'
					: 'Proses dibatalkan. Tidak ada file yang disimpan.';
			} else {
				error = message;
			}
		} finally {
			stopListening?.();
			stopListening = undefined;
			busy = false;
			percent = null;
		}
	}

	const shown = $derived(result?.outputs.slice(0, 6) ?? []);
	const folder = $derived(result?.outputs.length ? dirName(result.outputs[0].path) : '');
</script>

<EngineNotice {engines} bind:ready />

<div class="actions pick">
	<button class="btn" onclick={choose} disabled={busy}>
		{inputs.length ? (multiple ? 'Ganti pilihan' : 'Pilih file lain') : pickLabel}
	</button>
	{#if inputs.length === 1}
		<span class="grow trunc" title={inputs[0]}>{baseName(inputs[0])}</span>
	{:else if inputs.length > 1}
		<span class="grow">{inputs.length} file dipilih</span>
	{/if}
</div>

{#if inputs.length}
	{#if controls}<div class="fields">{@render controls(inputs)}</div>{/if}
	<div class="actions">
		<button class="btn primary" onclick={run} disabled={busy || !ready || !canRun(inputs)}>
			{busy ? busyLabel : actionLabel}
		</button>
		{#if busy}
			<button class="btn" onclick={() => cancelJob(jobId)}>Batalkan</button>
		{/if}
	</div>
{/if}

{#if busy}
	<progress aria-label={busyLabel} value={percent ?? undefined} max="100"></progress>
	<p class="muted" role="status">
		{percent === null ? 'File besar bisa memakan waktu beberapa menit.' : `${Math.round(percent)}%`}
		Jangan tutup aplikasi.
	</p>
{/if}
{#if notice}<p class="muted" role="status">{notice}</p>{/if}
{#if error}<p class="err" role="alert">{error}</p>{/if}

{#if result}
	<section class="done" class:bad={!result.outputs.length} in:pop aria-live="polite">
		<h2 class="h">
			{result.outputs.length ? 'Selesai' : 'Tidak ada hasil'}. {describeResult(result, noun)}
		</h2>
		{#if result.outputs.length}
			<p class="mono path">{folder}</p>
			<ul class="files">
				{#each shown as o (o.path)}
					<li>
						<span class="trunc">{baseName(o.path)}</span>
						<span class="muted">
							{o.bytes_in ? `${formatBytes(o.bytes_in)} menjadi ` : ''}{formatBytes(o.bytes_out)}
						</span>
					</li>
				{/each}
			</ul>
			{#if result.outputs.length > shown.length}
				<p class="muted">dan {result.outputs.length - shown.length} file lainnya.</p>
			{/if}
		{/if}
		{#if resultNote}<p class="muted">{resultNote}</p>{/if}
		{#each result.notes ?? [] as n (n)}<p class="muted">{n}</p>{/each}
		{#if result.errors.length}
			<ul class="errs" role="alert">
				{#each result.errors as e (e.input)}
					<li><strong>{baseName(e.input)}</strong>: {e.message}</li>
				{/each}
			</ul>
		{/if}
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
	.done.bad {
		border-color: var(--danger);
	}
	.h {
		font-size: 1.1rem;
		margin-bottom: 0.4rem;
	}
	.path {
		margin: 0 0 0.6rem;
		overflow-wrap: anywhere;
	}
	.files,
	.errs {
		list-style: none;
		margin: 0 0 0.5rem;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.files li {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
	}
	.errs {
		color: var(--danger);
	}
</style>
