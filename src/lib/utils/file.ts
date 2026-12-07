export function downloadBlob(blob: Blob, filename: string) {
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.append(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function formatBytes(n: number) {
	if (n >= 1_048_576) return (n / 1_048_576).toFixed(2) + ' MB';
	return Math.max(1, Math.round(n / 1024)) + ' KB';
}

/** Nama tanpa ekstensi terakhir. */
export function baseName(name: string, fallback = 'file') {
	return name.replace(/\.[^./\\]+$/, '') || fallback;
}

export function errorMessage(e: unknown, fallback = 'Terjadi kesalahan.') {
	return e instanceof Error && e.message ? e.message : fallback;
}

export async function readBytes(file: Blob) {
	return new Uint8Array(await file.arrayBuffer());
}

/** Salin Uint8Array ke buffer baru agar tipenya ArrayBuffer murni (BlobPart-safe). */
export function bytesToBlob(bytes: Uint8Array, type: string) {
	return new Blob([bytes.slice()], { type });
}
