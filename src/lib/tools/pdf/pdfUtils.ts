import { PDFDocument } from 'pdf-lib';
import { bytesToBlob, readBytes } from '#lib/utils/file.js';

export async function loadPdf(file: File): Promise<PDFDocument> {
	try {
		return await PDFDocument.load(await readBytes(file));
	} catch (e) {
		const msg = e instanceof Error ? e.message : '';
		if (/encrypt/i.test(msg)) {
			throw new Error(`"${file.name}" dikunci dengan password, jadi tidak bisa diproses.`, {
				cause: e
			});
		}
		throw new Error(`"${file.name}" bukan PDF yang valid atau rusak.`, { cause: e });
	}
}

export async function savePdf(doc: PDFDocument): Promise<Blob> {
	return bytesToBlob(await doc.save(), 'application/pdf');
}

/** Salin halaman (indeks basis 0, urutan dipertahankan) ke dokumen baru. */
export async function extractPages(src: PDFDocument, indices: number[]): Promise<PDFDocument> {
	const out = await PDFDocument.create();
	const pages = await out.copyPages(src, indices);
	pages.forEach((p) => out.addPage(p));
	return out;
}

export async function loadPdfjs() {
	const pdfjs = await import('pdfjs-dist');
	const { default: workerSrc } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
	pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
	return pdfjs;
}
