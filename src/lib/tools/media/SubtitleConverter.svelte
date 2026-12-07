<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';
	import DropZone from '#lib/components/DropZone.svelte';
	import { baseName, downloadBlob, errorMessage } from '#lib/utils/file.js';
	import { formatSrt, formatVtt, parseSubtitle, shiftCues } from './subtitle.js';

	let input = $state('');
	let fileName = $state('subtitle');
	let to = $state<'srt' | 'vtt'>('vtt');
	let shift = $state(0);

	const result = $derived.by(() => {
		if (!input.trim()) return { out: '', error: '' };
		try {
			let cues = parseSubtitle(input);
			if (shift) cues = shiftCues(cues, Math.round(shift * 1000));
			return { out: to === 'srt' ? formatSrt(cues) : formatVtt(cues), error: '' };
		} catch (e) {
			return { out: '', error: errorMessage(e) };
		}
	});

	async function load(files: File[]) {
		input = await files[0].text();
		fileName = baseName(files[0].name, 'subtitle');
		to = /^\s*WEBVTT/.test(input) ? 'srt' : 'vtt';
	}
</script>

<DropZone
	accept=".srt,.vtt,text/vtt"
	multiple={false}
	label="Pilih file subtitle (.srt / .vtt)"
	onfiles={load}
/>

<div class="fields">
	<label class="field">
		Format hasil
		<select bind:value={to}>
			<option value="vtt">WebVTT (.vtt)</option>
			<option value="srt">SubRip (.srt)</option>
		</select>
	</label>
	<label class="field">
		Geser waktu (detik)
		<input type="number" step="0.1" bind:value={shift} />
		<small>Negatif = lebih cepat, positif = lebih lambat.</small>
	</label>
</div>

<div class="cols">
	<label class="field">
		Input (atau tempel di sini)
		<textarea bind:value={input} spellcheck="false" style="min-height:300px"></textarea>
	</label>
	<label class="field">
		Hasil
		<textarea readonly value={result.out} style="min-height:300px" aria-invalid={!!result.error}
		></textarea>
	</label>
</div>

{#if result.error}<p class="err" role="alert">{result.error}</p>{/if}

<div class="actions">
	<button
		class="btn primary"
		disabled={!result.out}
		onclick={() =>
			downloadBlob(
				new Blob([result.out], { type: 'text/plain;charset=utf-8' }),
				`${fileName}.${to}`
			)}
	>
		Unduh .{to}
	</button>
	<CopyButton text={result.out} />
</div>
