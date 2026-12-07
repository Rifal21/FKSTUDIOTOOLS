<script lang="ts">
	import { pop } from '#lib/motion.js';
	import { downloadBlob, formatBytes } from '#lib/utils/file.js';
	import { zipFiles, type OutFile } from '#lib/utils/zip.js';

	interface Props {
		files: OutFile[];
		zipName?: string;
	}
	let { files, zipName = 'hasil.zip' }: Props = $props();

	let zipping = $state(false);

	async function downloadAll() {
		zipping = true;
		try {
			downloadBlob(await zipFiles(files), zipName);
		} finally {
			zipping = false;
		}
	}
</script>

{#if files.length}
	<section class="done" in:pop>
		<h2 class="h">Selesai, {files.length} file siap diunduh</h2>
		<ul class="list">
			{#each files as f, i (i)}
				<li in:pop={{ delay: 70 + Math.min(i, 8) * 55 }}>
					<div class="grow">
						<strong class="trunc">{f.name}</strong>
						<small class="muted">
							{formatBytes(f.blob.size)}{f.note ? `. ${f.note}` : ''}
						</small>
					</div>
					<button class="btn sm" onclick={() => downloadBlob(f.blob, f.name)}>Unduh</button>
				</li>
			{/each}
		</ul>
		{#if files.length > 1}
			<button class="btn primary" onclick={downloadAll} disabled={zipping}>
				{zipping ? 'Menyiapkan ZIP…' : 'Unduh semua (ZIP)'}
			</button>
		{/if}
	</section>
{/if}

<style>
	.done {
		margin-top: 1.5rem;
		padding: 1.1rem 1.2rem 1.3rem;
		border-radius: var(--r-panel);
		background: var(--surface-2);
		border: 1.5px solid var(--ok);
	}
	.h {
		font-size: 1.1rem;
		margin: 0 0 0.75rem;
		color: var(--ok);
	}
	.list li {
		background: var(--surface);
	}
</style>
