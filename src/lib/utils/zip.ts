import { zipSync } from 'fflate';
import { bytesToBlob, readBytes } from './file';

export interface OutFile {
	name: string;
	blob: Blob;
	/** Keterangan singkat yang ditampilkan di samping hasil, mis. "Turun 42%". */
	note?: string;
}

/** Nama unik di dalam ZIP: foto.png, foto (2).png, ... */
export function uniqueNames(names: string[]) {
	const seen = new Map<string, number>();
	return names.map((name) => {
		const n = (seen.get(name) ?? 0) + 1;
		seen.set(name, n);
		if (n === 1) return name;
		const dot = name.lastIndexOf('.');
		return dot > 0 ? `${name.slice(0, dot)} (${n})${name.slice(dot)}` : `${name} (${n})`;
	});
}

export async function zipFiles(files: OutFile[]): Promise<Blob> {
	const names = uniqueNames(files.map((f) => f.name));
	const entries: Record<string, Uint8Array> = {};
	for (const [i, f] of files.entries()) entries[names[i]] = await readBytes(f.blob);
	// Level 0: gambar/PDF/media sudah terkompresi, ZIP hanya sebagai wadah.
	return bytesToBlob(zipSync(entries, { level: 0 }), 'application/zip');
}
