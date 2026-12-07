<script lang="ts">
	import CopyButton from '#lib/components/CopyButton.svelte';
	import DropZone from '#lib/components/DropZone.svelte';
	import { baseName, downloadBlob, errorMessage, formatBytes } from '#lib/utils/file.js';
	import {
		FORMATS,
		buildXlsx,
		detectFormat,
		parseText,
		parseXlsx,
		stringifyText,
		toRows,
		type DataFormat
	} from './dataconv.js';

	let from = $state<DataFormat>('csv');
	let to = $state<DataFormat>('json');
	let src = $state('');
	let xlsxBuf = $state.raw<ArrayBuffer | null>(null);
	let fileName = $state('');
	let busy = $state(false);
	let error = $state('');
	let result = $state<{ blob: Blob; name: string; text?: string; rows: number } | null>(null);

	async function onFile(files: File[]) {
		const f = files[0];
		fileName = f.name;
		result = null;
		error = '';
		const fmt = detectFormat(f.name);
		if (fmt) from = fmt;
		if (fmt === 'xlsx') {
			xlsxBuf = await f.arrayBuffer();
			src = '';
		} else {
			xlsxBuf = null;
			src = await f.text();
		}
	}

	async function convert() {
		busy = true;
		error = '';
		result = null;
		try {
			let data: unknown;
			if (from === 'xlsx') {
				if (!xlsxBuf) throw new Error('Pilih file Excel terlebih dahulu.');
				data = await parseXlsx(xlsxBuf);
			} else {
				if (!src.trim()) throw new Error('Input masih kosong.');
				data = parseText(src, from);
			}
			const rows = toRows(data).length;
			const name = baseName(fileName || 'data') + '.' + FORMATS.find((f) => f.id === to)!.ext;
			if (to === 'xlsx') {
				const bytes = await buildXlsx(data);
				result = {
					blob: new Blob([bytes.slice()], {
						type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
					}),
					name,
					rows
				};
			} else {
				const text = stringifyText(data, to);
				result = { blob: new Blob([text], { type: 'text/plain;charset=utf-8' }), name, text, rows };
			}
		} catch (e) {
			error = errorMessage(e);
		} finally {
			busy = false;
		}
	}
</script>

<DropZone
	accept=".csv,.tsv,.json,.yaml,.yml,.xlsx,.xls"
	multiple={false}
	label="Pilih file data"
	onfiles={onFile}
/>
{#if fileName}<p class="muted">{fileName}</p>{/if}

<div class="fields">
	<label class="field">
		Dari
		<select bind:value={from}>
			{#each FORMATS as f (f.id)}<option value={f.id}>{f.name}</option>{/each}
		</select>
	</label>
	<label class="field">
		Ke
		<select bind:value={to}>
			{#each FORMATS as f (f.id)}<option value={f.id}>{f.name}</option>{/each}
		</select>
	</label>
</div>

{#if from === 'xlsx'}
	<p class="muted">
		{xlsxBuf
			? `File Excel siap dibaca (${formatBytes(xlsxBuf.byteLength)}). Hanya sheet pertama yang dikonversi.`
			: 'Pilih file Excel di atas.'}
	</p>
{:else}
	<label class="field">
		Atau tempel isi data di sini
		<textarea bind:value={src} spellcheck="false" style="min-height:220px"></textarea>
	</label>
{/if}

<div class="actions">
	<button class="btn primary" onclick={convert} disabled={busy}>
		{busy ? 'Mengonversi…' : 'Konversi'}
	</button>
</div>

{#if error}<p class="err" role="alert">{error}</p>{/if}

{#if result}
	<div aria-live="polite">
		<p class="muted">
			Selesai, {result.rows.toLocaleString('id-ID')} baris, {formatBytes(result.blob.size)}
		</p>
		{#if result.text !== undefined}
			<textarea
				readonly
				value={result.text.slice(0, 20000)}
				style="min-height:260px"
				aria-label="Hasil konversi"></textarea>
			{#if result.text.length > 20000}<p class="muted">
					Pratinjau dipotong 20.000 karakter; file unduhan lengkap.
				</p>{/if}
		{/if}
		<div class="actions">
			<button class="btn primary" onclick={() => downloadBlob(result!.blob, result!.name)}>
				Unduh {result.name}
			</button>
			{#if result.text !== undefined}<CopyButton text={result.text} />{/if}
		</div>
	</div>
{/if}
