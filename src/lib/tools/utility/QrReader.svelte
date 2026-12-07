<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';
	import DropZone from '#lib/components/DropZone.svelte';
	import { errorMessage } from '#lib/utils/file.js';

	let result = $state('');
	let error = $state('');
	let busy = $state(false);

	async function scan(files: File[]) {
		const file = files[0];
		busy = true;
		result = '';
		error = '';
		try {
			const bitmap = await createImageBitmap(file);
			// Perkecil gambar besar agar pemindaian tetap cepat.
			const k = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
			const w = Math.round(bitmap.width * k);
			const h = Math.round(bitmap.height * k);
			const canvas = new OffscreenCanvas(w, h);
			const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
			ctx.drawImage(bitmap, 0, 0, w, h);
			bitmap.close();
			const { default: jsQR } = await import('jsqr');
			const code = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, {
				inversionAttempts: 'attemptBoth'
			});
			if (code) result = code.data;
			else error = 'Tidak ada QR code yang terbaca di gambar ini.';
		} catch (e) {
			error = errorMessage(e, 'Gambar tidak bisa dibaca.');
		} finally {
			busy = false;
		}
	}
</script>

<DropZone accept="image/*" multiple={false} label="Pilih gambar berisi QR code" onfiles={scan} />

<div aria-live="polite" style="margin-top:1rem">
	{#if busy}<p>Memindai…</p>{/if}
	{#if error}<p class="err" role="alert">{error}</p>{/if}
	{#if result}
		<label class="field">
			Isi QR code
			<textarea readonly value={result} style="min-height:100px"></textarea>
		</label>
		<div class="actions"><CopyButton text={result} /></div>
	{/if}
</div>
