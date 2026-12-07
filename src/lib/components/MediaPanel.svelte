<script lang="ts">
	import DropZone from '#lib/components/DropZone.svelte';
	import FileOrderList from '#lib/components/FileOrderList.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import type { MediaJob } from '#lib/tools/media/MediaJob.svelte.js';

	interface Props {
		job: MediaJob;
		accept: string;
		accepts: (f: File) => boolean;
		label: string;
		runLabel: string;
		onrun: () => void;
		zipName?: string;
	}
	let { job, accept, accepts, label, runLabel, onrun, zipName }: Props = $props();
</script>

<DropZone {accept} {label} onfiles={(f: File[]) => job.add(f, accepts)} />
<FileOrderList bind:files={job.files} disabled={job.busy} />

<div class="actions">
	<button class="btn primary" onclick={onrun} disabled={job.busy || !job.files.length}>
		{job.busy ? 'Memproses…' : runLabel}
	</button>
	{#if job.busy}<button class="btn" onclick={() => job.cancel()}>Batalkan</button>{/if}
</div>

<div aria-live="polite">
	{#if job.busy}
		<p class="muted">{job.label}</p>
		{#if job.status === 'working'}
			<progress value={job.progress} max="1" style="width:100%"></progress>
			<small class="muted">{Math.round(job.progress * 100)}%</small>
		{/if}
	{/if}
	{#if job.error}<p class="err" role="alert" style="white-space:pre-line">{job.error}</p>{/if}
</div>

<ResultList files={job.results} {zipName} />
