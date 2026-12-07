<script lang="ts">
	import { resolve } from '$app/paths';

	const parts = [
		['FFmpeg (build WebAssembly, @ffmpeg/core)', 'GPL-2.0-or-later', 'Konversi audio dan video'],
		['@ffmpeg/ffmpeg', 'MIT', 'Penghubung FFmpeg ke browser'],
		['pdf.js', 'Apache-2.0', 'PDF ke gambar dan teks'],
		['pdf-lib', 'MIT', 'Gabung, pisah, dan atur halaman PDF'],
		['Tesseract.js', 'Apache-2.0', 'OCR'],
		['ONNX Runtime Web', 'MIT', 'Menjalankan model hapus latar gambar'],
		[
			'U2-Netp dan IS-Net (Xuebin Qin dkk.)',
			'Apache-2.0',
			'Model hapus latar gambar, diunduh saat pertama dipakai'
		],
		['jsQR', 'Apache-2.0', 'Pembaca QR code'],
		['qrcode', 'MIT', 'Pembuat QR code'],
		['SheetJS (xlsx)', 'Apache-2.0', 'Baca dan tulis Excel'],
		['PapaParse', 'MIT', 'CSV dan TSV'],
		['js-yaml', 'MIT', 'YAML'],
		['marked', 'MIT', 'Markdown'],
		['DOMPurify', 'MPL-2.0 atau Apache-2.0', 'Pembersih HTML pratinjau Markdown'],
		['diff', 'BSD-3-Clause', 'Bandingkan teks'],
		['fflate', 'MIT', 'Berkas ZIP'],
		['Plus Jakarta Sans', 'OFL-1.1', 'Huruf antarmuka']
	];
</script>

<svelte:head>
	<title>Lisensi dan atribusi | FKStudio Tools</title>
	<meta
		name="description"
		content="Daftar perangkat lunak sumber terbuka yang dipakai FKStudio Tools beserta lisensinya."
	/>
</svelte:head>

<div class="wrap page">
	<nav class="crumb" aria-label="Navigasi">
		<a href={resolve('/')}>Semua tool</a> <span aria-hidden="true">/</span> Lisensi
	</nav>
	<h1>Lisensi dan atribusi</h1>
	<p class="lead">FKStudio Tools berdiri di atas perangkat lunak sumber terbuka berikut.</p>

	<section class="gpl">
		<h2>Tentang FFmpeg</h2>
		<p>
			Tool audio dan video memakai build WebAssembly FFmpeg yang berlisensi GPL-2.0-or-later
			(menyertakan x264). Build itu dikirim ke browser kamu agar konversi bisa berjalan di
			perangkatmu. Kode sumbernya tersedia di
			<a href="https://github.com/ffmpegwasm/ffmpeg.wasm" rel="noopener noreferrer">
				ffmpegwasm/ffmpeg.wasm
			</a>
			dan
			<a href="https://ffmpeg.org/download.html#get-sources" rel="noopener noreferrer">
				ffmpeg.org
			</a>.
		</p>
	</section>

	<ul class="parts">
		{#each parts as [name, license, use] (name)}
			<li>
				<strong>{name}</strong>
				<span class="lic">{license}</span>
				<span class="muted">{use}</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.page {
		padding-block: 1.5rem 1rem;
		max-width: 860px;
	}
	.crumb {
		margin-bottom: 1.25rem;
		color: var(--muted);
		font-size: 0.92rem;
	}
	h1 {
		font-size: clamp(2rem, 5vw, 3rem);
		margin-bottom: 0.6rem;
	}
	.lead {
		color: var(--muted);
		font-size: 1.1rem;
	}
	.gpl {
		margin: 1.5rem 0 2rem;
		padding: 1.25rem 1.4rem;
		background: var(--surface);
		border: 1.5px solid var(--azure);
		border-radius: var(--r-panel);
	}
	.gpl h2 {
		font-size: 1.2rem;
		margin-bottom: 0.5rem;
	}
	.gpl p {
		margin: 0;
	}
	.parts {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.parts li {
		display: grid;
		grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1.4fr);
		gap: 0.5rem 1rem;
		align-items: baseline;
		padding: 0.8rem 1rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-btn);
	}
	.lic {
		font-weight: 700;
		color: var(--link);
	}
	@media (max-width: 640px) {
		.parts li {
			grid-template-columns: 1fr;
			gap: 0.1rem;
		}
	}
</style>
