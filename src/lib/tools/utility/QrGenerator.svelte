<script lang="ts">
	import { downloadBlob, errorMessage } from '#lib/utils/file.js';

	let text = $state('https://');
	let size = $state(512);
	let level = $state<'L' | 'M' | 'Q' | 'H'>('M');
	let margin = $state(2);
	let fg = $state('#000000');
	let bg = $state('#ffffff');
	let preview = $state('');
	let error = $state('');

	const opts = $derived({
		errorCorrectionLevel: level,
		margin,
		width: size,
		color: { dark: fg, light: bg }
	});

	$effect(() => {
		const value = text;
		const o = opts;
		let stale = false;
		if (!value.trim()) {
			preview = '';
			error = '';
			return;
		}
		import('qrcode')
			.then((QR) => QR.toDataURL(value, o))
			.then((url) => {
				if (stale) return;
				preview = url;
				error = '';
			})
			.catch((e) => {
				if (stale) return;
				preview = '';
				error = errorMessage(e, 'Teks terlalu panjang untuk QR code.');
			});
		return () => (stale = true);
	});

	async function savePng() {
		downloadBlob(await (await fetch(preview)).blob(), 'qr-code.png');
	}
	async function saveSvg() {
		const QR = await import('qrcode');
		const svg = await QR.toString(text, {
			type: 'svg',
			errorCorrectionLevel: level,
			margin,
			color: { dark: fg, light: bg }
		});
		downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'qr-code.svg');
	}
</script>

<div class="cols">
	<div>
		<label class="field">
			Teks atau URL
			<textarea bind:value={text} spellcheck="false" style="min-height:120px"></textarea>
		</label>
		<div class="fields">
			<label class="field">
				Ukuran: {size}px
				<input type="range" min="128" max="1024" step="64" bind:value={size} />
			</label>
			<label class="field">
				Koreksi error
				<select bind:value={level}>
					<option value="L">Rendah (7%)</option>
					<option value="M">Sedang (15%)</option>
					<option value="Q">Tinggi (25%)</option>
					<option value="H">Sangat tinggi (30%)</option>
				</select>
			</label>
			<label class="field">
				Margin: {margin}
				<input type="range" min="0" max="8" bind:value={margin} />
			</label>
			<label class="field">
				Warna kode
				<input type="color" bind:value={fg} />
			</label>
			<label class="field">
				Warna latar
				<input type="color" bind:value={bg} />
			</label>
		</div>
	</div>
	<div class="out">
		{#if preview}
			<img src={preview} alt="QR code dari teks yang dimasukkan" />
			<div class="actions">
				<button class="btn primary" onclick={savePng}>Unduh PNG</button>
				<button class="btn" onclick={saveSvg}>Unduh SVG</button>
			</div>
		{:else if error}
			<p class="err" role="alert">{error}</p>
		{:else}
			<p class="muted">Ketik sesuatu untuk membuat QR code.</p>
		{/if}
	</div>
</div>

<style>
	.out {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 1rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		min-height: 280px;
	}
	img {
		max-width: 100%;
		width: 320px;
		height: auto;
		image-rendering: pixelated;
		border: 1px solid var(--border);
	}
	input[type='color'] {
		width: 100%;
		height: 44px;
		padding: 2px;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: 8px;
	}
</style>
