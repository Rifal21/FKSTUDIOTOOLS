<script lang="ts">
	import { browser } from '$app/env';
	import { marked } from 'marked';
	import DOMPurify from 'dompurify';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import DropZone from '#lib/components/DropZone.svelte';
	import { baseName, downloadBlob } from '#lib/utils/file.js';

	let md = $state('# Halo\n\nTulis **Markdown** di sini.\n\n- satu\n- dua\n');
	let name = $state('dokumen');

	const html = $derived(
		browser ? DOMPurify.sanitize(marked.parse(md, { async: false, gfm: true })) : ''
	);

	const docStyle = `body{font:16px/1.6 system-ui,sans-serif;max-width:760px;margin:2rem auto;padding:0 1rem;color:#1d1b18}
pre,code{font-family:ui-monospace,monospace;background:#f3f1ec}pre{padding:1rem;overflow:auto;border-radius:6px}code{padding:.1em .3em;border-radius:4px}pre code{padding:0;background:none}
table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:.4rem .7rem}blockquote{margin-left:0;padding-left:1rem;border-left:4px solid #ddd;color:#555}img{max-width:100%}`;

	const fullDoc = $derived(
		`<!doctype html>\n<html lang="id">\n<head>\n<meta charset="utf-8">\n<title>${name.replace(/[<&]/g, '')}</title>\n<style>${docStyle}</style>\n</head>\n<body>\n${html}\n</body>\n</html>\n`
	);

	async function load(files: File[]) {
		md = await files[0].text();
		name = baseName(files[0].name, 'dokumen');
	}

	/** Cetak lewat iframe tersembunyi; di dialog cetak pilih "Simpan sebagai PDF". */
	function printPdf() {
		const frame = document.createElement('iframe');
		frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
		frame.srcdoc = fullDoc;
		frame.onload = () => {
			frame.contentWindow?.focus();
			frame.contentWindow?.print();
			setTimeout(() => frame.remove(), 60_000);
		};
		document.body.append(frame);
	}
</script>

<DropZone
	accept=".md,.markdown,.txt,text/markdown"
	multiple={false}
	label="Buka file .md (opsional)"
	onfiles={load}
/>

<div class="cols" style="margin-top:1rem">
	<label class="field">
		Markdown
		<textarea bind:value={md} spellcheck="false" style="min-height:420px"></textarea>
	</label>
	<div class="field">
		Pratinjau
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- sudah disanitasi DOMPurify -->
		<div class="preview panel">{@html html}</div>
	</div>
</div>

<div class="actions">
	<button
		class="btn primary"
		onclick={() => downloadBlob(new Blob([fullDoc], { type: 'text/html' }), name + '.html')}
	>
		Unduh HTML
	</button>
	<button class="btn" onclick={printPdf}>Cetak / Simpan PDF</button>
	<CopyButton text={html} label="Salin HTML" />
</div>
<p class="muted">Untuk PDF: pilih "Simpan sebagai PDF" sebagai printer pada dialog cetak.</p>

<style>
	.preview {
		min-height: 420px;
		overflow: auto;
		font-weight: 400;
		line-height: 1.6;
	}
	.preview :global(pre) {
		background: var(--surface-2);
		padding: 0.75rem;
		border-radius: 6px;
		overflow: auto;
	}
	.preview :global(code) {
		font-family: var(--mono);
		font-size: 0.9em;
	}
	.preview :global(table) {
		border-collapse: collapse;
	}
	.preview :global(td),
	.preview :global(th) {
		border: 1px solid var(--border);
		padding: 0.3rem 0.6rem;
	}
	.preview :global(img) {
		max-width: 100%;
	}
	.preview :global(blockquote) {
		margin-left: 0;
		padding-left: 1rem;
		border-left: 4px solid var(--border);
		color: var(--muted);
	}
</style>
