<script lang="ts">
	import DropZone from '#lib/components/DropZone.svelte';
	import ResultList from '#lib/components/ResultList.svelte';
	import { leave, pop } from '#lib/motion.js';
	import { describeErrors, runBatch } from '#lib/utils/batch.js';
	import { bytesToBlob, errorMessage, formatBytes, readBytes } from '#lib/utils/file.js';
	import type { OutFile } from '#lib/utils/zip.js';
	import { canvasToBlob, drawPlan, loadBitmap, outName, release, sameType } from './canvas.js';
	import {
		formatGps,
		hasStrippable,
		imageKind,
		readExif,
		stripJpeg,
		stripPng,
		type ExifInfo,
		type ImageKind
	} from './exif.js';

	interface Entry {
		file: File;
		kind: ImageKind;
		info: ExifInfo | null;
		/** Ada sesuatu yang bisa dibuang (EXIF, XMP, komentar, teks PNG). */
		strippable: boolean;
		bytes: Uint8Array;
	}

	let entries = $state.raw<Entry[]>([]);
	let reading = $state(false);
	let busy = $state(false);
	let error = $state('');
	let results = $state.raw<OutFile[]>([]);

	const KIND_LABEL: Record<ImageKind, string> = {
		jpeg: 'JPG',
		png: 'PNG',
		webp: 'WebP',
		other: 'Gambar'
	};

	async function add(list: File[]) {
		const images = list.filter((f) => f.type.startsWith('image/'));
		if (!images.length) {
			error = 'Pilih file gambar.';
			return;
		}
		error = '';
		results = [];
		reading = true;
		try {
			const added: Entry[] = [];
			for (const file of images) {
				const bytes = await readBytes(file);
				added.push({
					file,
					bytes,
					kind: imageKind(bytes),
					info: readExif(bytes),
					strippable: hasStrippable(bytes)
				});
			}
			entries = [...entries, ...added];
		} catch (e) {
			error = errorMessage(e);
		} finally {
			reading = false;
		}
	}

	/** Foto miring yang dibenarkan lewat tag orientasi: membuang tag tanpa menggambar ulang akan memutarnya. */
	const needsRedraw = (e: Entry) =>
		(e.kind === 'jpeg' && (e.info?.orientation ?? 1) > 1) ||
		e.kind === 'webp' ||
		e.kind === 'other';

	async function clean() {
		busy = true;
		error = '';
		results = [];
		try {
			const { outs, errors } = await runBatch(
				entries.map((e) => e.file),
				async (file, i) => {
					const e = entries[i];
					if (needsRedraw(e)) {
						const type = sameType(file);
						const bmp = await loadBitmap(file);
						try {
							// createImageBitmap sudah menerapkan orientasi EXIF, jadi hasilnya tegak.
							const size = { width: bmp.width, height: bmp.height };
							const canvas = drawPlan(bmp, { out: size, src: { x: 0, y: 0, ...size } }, type);
							const blob = await canvasToBlob(canvas, type, 0.95);
							release(canvas);
							return {
								name: outName(file.name, '-bersih', type),
								blob,
								note: 'Digambar ulang tanpa metadata, kualitas 95%'
							};
						} finally {
							bmp.close();
						}
					}
					const stripped = e.kind === 'jpeg' ? stripJpeg(e.bytes) : stripPng(e.bytes);
					const type = e.kind === 'jpeg' ? 'image/jpeg' : 'image/png';
					return {
						name: outName(file.name, '-bersih', type),
						blob: bytesToBlob(stripped, type),
						note: e.strippable
							? `Metadata dibuang, piksel tidak diubah (${formatBytes(e.bytes.length - stripped.length)} lebih ringan)`
							: 'Tidak ada metadata yang perlu dibuang'
					};
				}
			);
			results = outs;
			if (errors.length) error = describeErrors(errors);
		} catch (err) {
			error = errorMessage(err);
		} finally {
			busy = false;
		}
	}

	const rows = (e: Entry): [string, string][] => {
		const i = e.info;
		if (!i) return [];
		return (
			[
				['Kamera atau perangkat', i.camera],
				['Lensa', i.lens],
				['Waktu pengambilan', i.takenAt],
				['Perangkat lunak', i.software],
				['Orientasi', i.orientation > 1 ? `Disimpan miring (kode ${i.orientation})` : undefined]
			] as [string, string | undefined][]
		).filter((r): r is [string, string] => !!r[1]);
	};

	const withGps = $derived(entries.filter((e) => e.info?.gps).length);
</script>

<DropZone accept="image/*" label="Pilih gambar" onfiles={add} />
{#if reading}<p class="muted" role="status">Membaca metadata…</p>{/if}

{#if entries.length}
	{#if withGps}
		<p class="warn" role="status">
			<strong>Perhatian:</strong>
			{withGps} dari {entries.length} gambar menyimpan lokasi pengambilan. Siapa pun yang menerima file
			aslinya bisa melihatnya.
		</p>
	{/if}

	<ul class="cards">
		{#each entries as e (e.file)}
			<li class="card" in:pop out:leave>
				<header>
					<div class="grow">
						<strong class="trunc">{e.file.name}</strong>
						<small class="muted">{KIND_LABEL[e.kind]}, {formatBytes(e.file.size)}</small>
					</div>
					<button
						class="btn sm"
						disabled={busy}
						onclick={() => {
							entries = entries.filter((x) => x !== e);
							results = [];
						}}
						aria-label="Hapus {e.file.name} dari daftar"
					>
						Hapus
					</button>
				</header>

				{#if e.info}
					<dl>
						{#each rows(e) as [k, v] (k)}
							<dt>{k}</dt>
							<dd>{v}</dd>
						{/each}
						{#if e.info.gps}
							<dt>Lokasi GPS</dt>
							<dd class="gps">Ada: {formatGps(e.info.gps)}</dd>
						{/if}
					</dl>
				{:else if e.strippable}
					<p class="muted">
						Tidak ada EXIF yang terbaca, tapi ada data tambahan (teks, XMP, atau komentar) yang bisa
						dibuang.
					</p>
				{:else}
					<p class="muted">
						{e.kind === 'webp' || e.kind === 'other'
							? 'Metadata format ini tidak dibaca di sini. Tombol bersihkan akan menggambar ulang gambarnya tanpa metadata.'
							: 'Tidak ada metadata yang terbaca.'}
					</p>
				{/if}
			</li>
		{/each}
	</ul>

	<div class="actions">
		<button class="btn primary" onclick={clean} disabled={busy}>
			{busy ? 'Membersihkan…' : `Hapus metadata dari ${entries.length} gambar`}
		</button>
		<button
			class="btn"
			disabled={busy}
			onclick={() => {
				entries = [];
				results = [];
			}}
		>
			Kosongkan daftar
		</button>
	</div>
	<p class="muted how">
		JPG dan PNG dibersihkan tanpa mengubah piksel sama sekali. Foto JPG yang disimpan miring, serta
		WebP, digambar ulang agar tidak berubah arah.
	</p>
{/if}

{#if error}<p class="err" role="alert" style="white-space: pre-line">{error}</p>{/if}
<ResultList files={results} zipName="gambar-bersih.zip" />

<style>
	.warn {
		margin: 1rem 0;
		padding: 0.8rem 1rem;
		border: 2px solid var(--danger);
		border-radius: var(--r-btn);
		background: var(--surface);
	}
	.cards {
		list-style: none;
		margin: 1rem 0;
		padding: 0;
		display: grid;
		gap: 0.75rem;
	}
	.card {
		padding: 0.85rem 1rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-btn);
	}
	header {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}
	dl {
		display: grid;
		grid-template-columns: minmax(130px, max-content) 1fr;
		gap: 0.3rem 1rem;
		margin: 0.7rem 0 0;
	}
	dt {
		color: var(--muted);
		font-weight: 600;
	}
	dd {
		margin: 0;
		overflow-wrap: anywhere;
	}
	.gps {
		font-weight: 800;
		color: var(--danger);
	}
	.how {
		max-width: 62ch;
	}
	@media (max-width: 520px) {
		dl {
			grid-template-columns: 1fr;
		}
		dd {
			margin-bottom: 0.4rem;
		}
	}
</style>
