<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';
	import DropZone from '#lib/components/DropZone.svelte';
	import FileOrderList from '#lib/components/FileOrderList.svelte';
	import { baseName, downloadBlob, errorMessage } from '#lib/utils/file.js';

	let files = $state<File[]>([]);
	let lang = $state('ind+eng');
	let busy = $state(false);
	let status = $state('');
	let progress = $state(0);
	let error = $state('');
	let results = $state.raw<{ name: string; text: string }[]>([]);

	const combined = $derived(
		results.length === 1
			? results[0].text
			: results.map((r) => `=== ${r.name} ===\n${r.text}`).join('\n\n')
	);

	async function run() {
		busy = true;
		error = '';
		results = [];
		progress = 0;
		let worker;
		try {
			const { createWorker } = await import('tesseract.js');
			status = 'Memuat mesin OCR dan data bahasa (hanya saat pertama)…';
			let current = 0;
			worker = await createWorker(lang, 1, {
				logger: (m) => {
					if (m.status === 'recognizing text') {
						progress = (current + m.progress) / files.length;
					}
				}
			});
			const out: { name: string; text: string }[] = [];
			for (const [i, f] of files.entries()) {
				current = i;
				status = `(${i + 1}/${files.length}) ${f.name}`;
				const { data } = await worker.recognize(f);
				out.push({ name: f.name, text: data.text.trim() });
			}
			results = out;
			progress = 1;
			status = '';
			if (!out.some((r) => r.text))
				error = 'Tidak ada teks yang terdeteksi. Coba gambar yang lebih tajam atau bahasa lain.';
		} catch (e) {
			error = errorMessage(
				e,
				'OCR gagal. Pastikan koneksi internet aktif untuk mengunduh data bahasa.'
			);
		} finally {
			await worker?.terminate();
			busy = false;
		}
	}
</script>

<DropZone
	accept="image/*"
	label="Pilih gambar berisi teks"
	onfiles={(f: File[]) => files.push(...f.filter((x) => x.type.startsWith('image/')))}
/>
<FileOrderList bind:files disabled={busy} />

<div class="fields">
	<label class="field">
		Bahasa teks
		<select bind:value={lang} disabled={busy}>
			<option value="ind+eng">Indonesia + Inggris</option>
			<option value="ind">Indonesia</option>
			<option value="eng">Inggris</option>
		</select>
	</label>
</div>

<div class="actions">
	<button class="btn primary" onclick={run} disabled={busy || !files.length}>
		{busy ? 'Membaca…' : 'Ekstrak teks'}
	</button>
</div>

<div aria-live="polite">
	{#if busy}
		<p class="muted">{status}</p>
		<progress value={progress} max="1" style="width:100%"></progress>
	{/if}
	{#if error}<p class="err" role="alert">{error}</p>{/if}
</div>

{#if results.some((r) => r.text)}
	<textarea readonly value={combined} style="min-height:300px" aria-label="Teks hasil OCR"
	></textarea>
	<div class="actions">
		<button
			class="btn primary"
			onclick={() =>
				downloadBlob(
					new Blob([combined], { type: 'text/plain;charset=utf-8' }),
					baseName(results[0].name, 'ocr') + '.txt'
				)}
		>
			Unduh .txt
		</button>
		<CopyButton text={combined} />
	</div>
{/if}
<p class="muted">
	Gambarmu tidak diunggah. Hanya data bahasa OCR (beberapa MB) yang diunduh dari CDN saat pertama
	kali dipakai.
</p>
