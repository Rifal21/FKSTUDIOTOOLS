import {
	applyMask,
	coverage,
	tooLarge,
	toInput,
	toMask,
	type Backdrop,
	type BgModel
} from './bgremove.js';
import type { BgEngine } from './bgengine.js';
import { canvasToBlob, context2d, loadBitmap, newCanvas, release } from './canvas.js';

export interface RemoveResult {
	blob: Blob;
	/** Bagian gambar yang dikenali sebagai objek, 0..1. */
	covered: number;
	width: number;
	height: number;
}

/** Mask size x size menjadi mask width x height (interpolasi halus lewat kanvas). */
function scaleMask(mask: Uint8ClampedArray, size: number, width: number, height: number) {
	const small = newCanvas({ width: size, height: size });
	const sctx = context2d(small);
	const img = sctx.createImageData(size, size);
	for (let i = 0; i < mask.length; i++) {
		const o = i * 4;
		img.data[o] = img.data[o + 1] = img.data[o + 2] = mask[i];
		img.data[o + 3] = 255;
	}
	sctx.putImageData(img, 0, 0);
	const big = newCanvas({ width, height });
	const bctx = context2d(big);
	bctx.imageSmoothingEnabled = true;
	bctx.drawImage(small, 0, 0, width, height);
	const px = bctx.getImageData(0, 0, width, height).data;
	const out = new Uint8ClampedArray(width * height);
	for (let i = 0; i < out.length; i++) out[i] = px[i * 4];
	release(small);
	release(big);
	return out;
}

/** Hapus latar satu gambar. Model sudah dimuat ke engine. */
export async function removeBackground(
	file: File,
	model: BgModel,
	engine: BgEngine,
	backdrop: Backdrop
): Promise<RemoveResult> {
	const bmp = await loadBitmap(file);
	try {
		const { width, height } = bmp;
		const big = tooLarge(width, height);
		if (big) throw new Error(big);

		// 1. Kecilkan ke ukuran masukan model dan jalankan.
		const input = newCanvas({ width: model.size, height: model.size });
		const ictx = context2d(input);
		ictx.drawImage(bmp, 0, 0, model.size, model.size);
		const tensor = toInput(ictx.getImageData(0, 0, model.size, model.size).data, model);
		release(input);
		const mask = toMask(await engine.run(tensor, model.size));

		// 2. Terapkan mask ke gambar dalam ukuran aslinya.
		const full = scaleMask(mask, model.size, width, height);
		const canvas = newCanvas({ width, height });
		const ctx = context2d(canvas);
		ctx.drawImage(bmp, 0, 0);
		const data = ctx.getImageData(0, 0, width, height);
		applyMask(data.data, full, backdrop);
		ctx.putImageData(data, 0, 0);
		const blob = await canvasToBlob(canvas, 'image/png');
		release(canvas);
		return { blob, covered: coverage(full), width, height };
	} finally {
		bmp.close();
	}
}
