export type ImageFormat = 'png' | 'jpeg' | 'webp';

export const FORMAT_MIME: Record<ImageFormat, string> = {
	png: 'image/png',
	jpeg: 'image/jpeg',
	webp: 'image/webp'
};

export const FORMAT_EXT: Record<ImageFormat, string> = {
	png: 'png',
	jpeg: 'jpg',
	webp: 'webp'
};

export interface ConvertOptions {
	format: ImageFormat;
	/** 0.1 – 1, hanya berlaku untuk JPG dan WebP */
	quality: number;
	/** Lebar maksimum dalam px; 0 = ukuran asli. Rasio selalu dijaga. */
	maxWidth: number;
}

/** Hitung ukuran akhir tanpa pernah memperbesar gambar. */
export function fitWidth(width: number, height: number, maxWidth: number) {
	if (!maxWidth || width <= maxWidth) return { width, height };
	return { width: maxWidth, height: Math.max(1, Math.round((height * maxWidth) / width)) };
}

export function outputName(inputName: string, format: ImageFormat) {
	const base = inputName.replace(/\.[^./\\]+$/, '') || 'gambar';
	return `${base}.${FORMAT_EXT[format]}`;
}

export async function convertImage(file: Blob, opts: ConvertOptions): Promise<Blob> {
	const bitmap = await createImageBitmap(file);
	try {
		const { width, height } = fitWidth(bitmap.width, bitmap.height, opts.maxWidth);
		const canvas = new OffscreenCanvas(width, height);
		const ctx = canvas.getContext('2d');
		if (!ctx) throw new Error('Canvas 2D tidak tersedia di browser ini.');
		// JPG tidak punya alpha: isi putih agar area transparan tidak jadi hitam.
		if (opts.format === 'jpeg') {
			ctx.fillStyle = '#fff';
			ctx.fillRect(0, 0, width, height);
		}
		ctx.drawImage(bitmap, 0, 0, width, height);
		return await canvas.convertToBlob({ type: FORMAT_MIME[opts.format], quality: opts.quality });
	} finally {
		bitmap.close();
	}
}
