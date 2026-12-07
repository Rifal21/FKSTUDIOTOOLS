<script lang="ts">
	import { extOf } from '#lib/platform.js';
	import NativeJob from './NativeJob.svelte';
	import { OFFICE_EXT, TARGET_LABEL, resolveTarget, targetsFor } from './formats.js';

	let wanted = $state('pdf');
	const targetFor = (inputs: string[]) => resolveTarget(extOf(inputs[0]), wanted);
</script>

<NativeJob
	engines={['libreoffice']}
	command="document_convert"
	extensions={OFFICE_EXT}
	output="save"
	saveExt={targetFor}
	suffix="-konversi"
	options={(inputs: string[]) => ({ target: targetFor(inputs) })}
	pickLabel="Pilih dokumen"
	actionLabel="Ubah dokumen"
	busyLabel="Mengubah dokumen…"
>
	{#snippet controls(inputs: string[])}
		<label class="field">
			Ubah ke
			<select value={targetFor(inputs)} onchange={(e) => (wanted = e.currentTarget.value)}>
				{#each targetsFor(extOf(inputs[0])) as t (t)}
					<option value={t}>{TARGET_LABEL[t]}</option>
				{/each}
			</select>
		</label>
	{/snippet}
</NativeJob>
<p class="muted">
	Word, Excel, dan PowerPoint dapat diubah ke format sejenis. Dari Excel ke CSV, hanya lembar
	pertama yang disimpan.
</p>
