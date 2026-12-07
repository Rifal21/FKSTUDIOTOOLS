import { describe, expect, it } from 'vitest';
import { describeErrors, runBatch } from './batch.js';

const f = (name: string) => new File(['x'], name);

describe('runBatch', () => {
	it('satu file gagal tidak menghentikan sisanya', async () => {
		const seen: number[] = [];
		const r = await runBatch(
			[f('a.png'), f('rusak.png'), f('c.png')],
			(file) => {
				if (file.name === 'rusak.png') return Promise.reject(new Error('tidak bisa dibaca'));
				return Promise.resolve({ name: file.name, blob: new Blob([file.name]) });
			},
			(done) => seen.push(done)
		);
		expect(r.outs.map((o) => o.name)).toEqual(['a.png', 'c.png']);
		expect(r.errors).toEqual([{ name: 'rusak.png', message: 'tidak bisa dibaca' }]);
		expect(seen).toEqual([1, 2, 3]);
	});
	it('galat bukan Error tetap punya pesan', async () => {
		// Sengaja menolak dengan bukan-Error: menguji galat dari pustaka yang melempar teks.
		// eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
		const r = await runBatch([f('x.png')], () => Promise.reject('aneh'));
		expect(r.errors[0].message).toBe('Gagal diproses.');
	});
	it('describeErrors menulis satu baris per file', () => {
		expect(
			describeErrors([
				{ name: 'a', message: 'x' },
				{ name: 'b', message: 'y' }
			])
		).toBe('a: x\nb: y');
	});
});
