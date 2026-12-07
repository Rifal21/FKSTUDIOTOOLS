import { describe, expect, it } from 'vitest';
import {
	BACKDROP_PRESETS,
	BG_MODELS,
	BG_MODEL_LIST,
	applyMask,
	coverage,
	hexToRgb,
	sha256Hex,
	toInput,
	toMask,
	tooLarge
} from './bgremove.js';
import { loadModelBytes } from './bgmodel.js';

const plain = (scaleByMax: boolean) => ({
	size: 2,
	mean: [0, 0, 0] as [number, number, number],
	std: [1, 1, 1] as [number, number, number],
	scaleByMax
});
const px = (...rgba: number[]) => new Uint8ClampedArray(rgba);

describe('model', () => {
	it('alamat dikunci ke revisi dan hash berbentuk sha-256', () => {
		for (const m of BG_MODEL_LIST) {
			expect(m.url, m.id).toMatch(
				/^https:\/\/huggingface\.co\/.+\/resolve\/[0-9a-f]{40}\/.+\.onnx$/
			);
			expect(m.sha256, m.id).toMatch(/^[0-9a-f]{64}$/);
			expect(m.bytes, m.id).toBeGreaterThan(1_000_000);
			expect(m.license, m.id).toBe('Apache-2.0');
		}
	});
	it('teks yang tampil tidak memakai tanda pisah terlarang', () => {
		for (const m of BG_MODEL_LIST) expect(m.label + m.hint).not.toMatch(/[—·]/);
		for (const p of BACKDROP_PRESETS) expect(p.label).not.toMatch(/[—·]/);
	});
});

describe('toInput', () => {
	const flat = (r: number, g: number, b: number, size = 2) => {
		const a = new Uint8ClampedArray(size * size * 4);
		for (let i = 0; i < size * size; i++) a.set([r, g, b, 255], i * 4);
		return a;
	};

	it('menyusun kanal berurutan CHW', () => {
		const m = plain(false);
		const t = toInput(flat(255, 0, 51), m);
		expect(t).toHaveLength(12);
		expect([...t.slice(0, 4)]).toEqual([1, 1, 1, 1]);
		expect([...t.slice(4, 8)]).toEqual([0, 0, 0, 0]);
		expect(t[8]).toBeCloseTo(0.2);
	});
	it('IS-Net: bagi 255 lalu kurangi 0,5', () => {
		const t = toInput(flat(255, 0, 255), {
			size: 2,
			mean: BG_MODELS.teliti.mean,
			std: BG_MODELS.teliti.std,
			scaleByMax: false
		});
		expect(t[0]).toBeCloseTo(0.5);
		expect(t[4]).toBeCloseTo(-0.5);
	});
	it('U2-Net: bagi nilai terbesar gambar, bukan 255', () => {
		const m = plain(true);
		const t = toInput(flat(100, 50, 10), m);
		expect(t[0]).toBeCloseTo(1);
		expect(t[4]).toBeCloseTo(0.5);
		expect(t[8]).toBeCloseTo(0.1);
	});
	it('gambar hitam penuh tidak menghasilkan NaN', () => {
		const m = plain(true);
		expect([...toInput(flat(0, 0, 0), m)].some(Number.isNaN)).toBe(false);
	});
	it('menolak ukuran yang tidak cocok', () => {
		expect(() => toInput(new Uint8ClampedArray(8), BG_MODELS.cepat)).toThrow(/tidak cocok/);
	});
});

describe('toMask', () => {
	it('meregangkan rentang ke 0..255', () => {
		expect([...toMask(new Float32Array([0.2, 0.3, 0.4]))]).toEqual([0, 128, 255]);
	});
	it('keluaran datar berarti tanpa objek, bukan objek penuh', () => {
		expect([...toMask(new Float32Array([0.7, 0.7, 0.7]))]).toEqual([0, 0, 0]);
	});
	it('menolak nilai tak terhingga', () => {
		expect(() => toMask(new Float32Array([0, Infinity]))).toThrow(/tidak valid/);
	});
});

describe('applyMask', () => {
	it('transparan: alpha mengikuti mask dan warna tidak berubah', () => {
		const out = applyMask(
			px(10, 20, 30, 255, 10, 20, 30, 255),
			new Uint8ClampedArray([255, 0]),
			null
		);
		expect([...out]).toEqual([10, 20, 30, 255, 10, 20, 30, 0]);
	});
	it('transparan: alpha asli ikut dikalikan', () => {
		const out = applyMask(px(1, 2, 3, 128), new Uint8ClampedArray([255]), null);
		expect(out[3]).toBe(128);
	});
	it('latar warna: objek utuh, latar murni, tepi tercampur, alpha penuh', () => {
		const out = applyMask(
			px(200, 0, 0, 255, 200, 0, 0, 255, 200, 0, 0, 255),
			new Uint8ClampedArray([255, 0, 128]),
			[0, 0, 255]
		);
		expect([...out.slice(0, 4)]).toEqual([200, 0, 0, 255]);
		expect([...out.slice(4, 8)]).toEqual([0, 0, 255, 255]);
		const edge = [...out.slice(8, 12)];
		expect(edge[0]).toBeGreaterThan(90);
		expect(edge[0]).toBeLessThan(110);
		expect(edge[2]).toBeGreaterThan(120);
		expect(edge[3]).toBe(255);
	});
	it('menolak ukuran mask yang salah', () => {
		expect(() => applyMask(px(0, 0, 0, 255), new Uint8ClampedArray(2), null)).toThrow(/Ukuran/);
	});
});

describe('util', () => {
	it('hexToRgb membaca #rrggbb dan menolak yang lain', () => {
		expect(hexToRgb('#d71920')).toEqual([215, 25, 32]);
		expect(hexToRgb('FFFFFF')).toEqual([255, 255, 255]);
		expect(() => hexToRgb('#fff')).toThrow(/Warna/);
	});
	it('semua warna bawaan sah', () => {
		for (const p of BACKDROP_PRESETS) if (p.color) expect(hexToRgb(p.color)).toHaveLength(3);
	});
	it('coverage menghitung bagian objek', () => {
		expect(coverage(new Uint8ClampedArray([255, 255, 0, 0]))).toBe(0.5);
		expect(coverage(new Uint8ClampedArray([]))).toBe(0);
	});
	it('tooLarge menahan gambar di atas batas', () => {
		expect(tooLarge(4000, 3000)).toBeNull();
		expect(tooLarge(9000, 6000)).toMatch(/terlalu besar/);
	});
	it('sha256Hex cocok dengan nilai baku', async () => {
		expect(await sha256Hex(new TextEncoder().encode('abc'))).toBe(
			'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
		);
	});
});

describe('loadModelBytes', () => {
	const payload = new TextEncoder().encode('abc');
	const model = {
		...BG_MODELS.cepat,
		bytes: payload.length,
		sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
	};
	const stream = (chunks: Uint8Array[]) =>
		new Response(
			new ReadableStream({
				start(c) {
					for (const k of chunks) c.enqueue(k);
					c.close();
				}
			})
		);

	it('mengunduh, menyambung potongan, dan melaporkan kemajuan', async () => {
		const real = globalThis.fetch;
		const seen: number[] = [];
		globalThis.fetch = () => Promise.resolve(stream([payload.slice(0, 1), payload.slice(1)]));
		try {
			const r = await loadModelBytes(model, { onProgress: (n) => seen.push(n) });
			expect(new TextDecoder().decode(r.bytes)).toBe('abc');
			expect(r.fromCache).toBe(false);
			expect(seen.at(-1)).toBe(3);
		} finally {
			globalThis.fetch = real;
		}
	});
	it('menolak berkas yang hash-nya tidak cocok', async () => {
		const real = globalThis.fetch;
		globalThis.fetch = () => Promise.resolve(stream([new TextEncoder().encode('xyz')]));
		try {
			await expect(loadModelBytes(model)).rejects.toThrow(/tidak cocok/);
		} finally {
			globalThis.fetch = real;
		}
	});
	it('galat HTTP dijelaskan, bukan dilempar mentah', async () => {
		const real = globalThis.fetch;
		globalThis.fetch = () => Promise.resolve(new Response('', { status: 503 }));
		try {
			await expect(loadModelBytes(model)).rejects.toThrow(/503/);
		} finally {
			globalThis.fetch = real;
		}
	});
	it('tanpa jaringan, pesannya menyuruh memeriksa koneksi', async () => {
		const real = globalThis.fetch;
		globalThis.fetch = () => Promise.reject(new TypeError('Failed to fetch'));
		try {
			await expect(loadModelBytes(model)).rejects.toThrow(/koneksi internet/);
		} finally {
			globalThis.fetch = real;
		}
	});
});
