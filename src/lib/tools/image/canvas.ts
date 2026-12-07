import { baseName } from '#lib/utils/file.js';
import type { Rect, ResizePlan, Size } from './geometry.js';

export type ImageType = 'image/png' | 'image/jpeg' | 'image/webp';

export const TYPE_EXT: Record<ImageType, string> = {
	'image/png': 'png',
	'image/jpeg': 'jpg',
	'image/webp': 'webp'
};

export const TYPE_LABEL: Record<ImageType, string> = {
	'image/png': 'PNG',
	'image/jpeg': 'JPG',
	'image/webp': 'WebP'
};

export const isLossy = (t: ImageType) => t !== 'image/png';

/** Format keluaran yang sama dengan asal bila browser bisa menulisnya, selain itu PNG. */
export function sameType(file: Blob): ImageType {
	return file.type === 'image/jpeg' || file.type === 'image/webp' ? file.type : 'image/png';
}

export function outName(name: string, suffix: string, type: ImageType) {
	return `${baseName(name, 'gambar')}${suffix}.${TYPE_EXT[type]}`;
}

export async function loadBitmap(file: File): Promise<ImageBitmap> {
	try {
		return await createImageBitmap(file);
	} catch (e) {
		throw new Error(
			'Gambar ini tidak bisa dibaca. Berkasnya rusak atau formatnya tidak didukung browser.',
			{
				cause: e
			}
		);
	}
}

export function newCanvas({ width, height }: Size): HTMLCanvasElement {
	const c = document.createElement('canvas');
	c.width = width;
	c.height = height;
	return c;
}

export function context2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
	const ctx = c.getContext('2d');
	if (!ctx) throw new Error('Canvas 2D tidak tersedia di browser ini.');
	ctx.imageSmoothingQuality = 'high';
	return ctx;
}

export async function canvasToBlob(
	c: HTMLCanvasElement,
	type: ImageType,
	quality = 0.9
): Promise<Blob> {
	const blob = await new Promise<Blob | null>((r) => c.toBlob(r, type, quality));
	if (!blob) throw new Error('Gagal membuat gambar hasil. Ukurannya mungkin terlalu besar.');
	if (blob.type !== type) {
		throw new Error(`Browser ini tidak bisa menyimpan ${TYPE_LABEL[type]}. Pilih format lain.`);
	}
	return blob;
}

/** Gambar sebagian bitmap ke kanvas baru berukuran plan.out. JPG diberi latar putih. */
export function drawPlan(
	bitmap: ImageBitmap,
	plan: ResizePlan,
	type: ImageType
): HTMLCanvasElement {
	const canvas = newCanvas(plan.out);
	const ctx = context2d(canvas);
	if (type === 'image/jpeg') {
		ctx.fillStyle = '#fff';
		ctx.fillRect(0, 0, plan.out.width, plan.out.height);
	}
	const s: Rect = plan.src;
	ctx.drawImage(bitmap, s.x, s.y, s.width, s.height, 0, 0, plan.out.width, plan.out.height);
	return canvas;
}

/** Lepas memori kanvas besar sesegera mungkin. */
export function release(c: HTMLCanvasElement) {
	c.width = c.height = 0;
}

/** Pratinjau: ukuran yang muat di sisi terpanjang tertentu, tanpa memperbesar. */
export function fitSide(size: Size, maxSide: number): Size {
	const k = Math.min(1, maxSide / Math.max(size.width, size.height));
	return {
		width: Math.max(1, Math.round(size.width * k)),
		height: Math.max(1, Math.round(size.height * k))
	};
}
