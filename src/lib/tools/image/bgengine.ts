import type { BgRequest, BgResponse } from './bgremove.worker';
import BgWorker from './bgremove.worker?worker';

type WithoutId<T> = T extends unknown ? Omit<T, 'id'> : never;

/** Pembungkus worker: satu sesi model, banyak gambar. Panggil dispose() saat selesai. */
export class BgEngine {
	#worker: Worker | undefined;
	#nextId = 1;
	#pending = new Map<number, { resolve: (r: BgResponse) => void; reject: (e: Error) => void }>();

	#ensure(): Worker {
		if (this.#worker) return this.#worker;
		const w = new BgWorker();
		w.onmessage = (e: MessageEvent<BgResponse>) => {
			const p = this.#pending.get(e.data.id);
			this.#pending.delete(e.data.id);
			p?.resolve(e.data);
		};
		w.onerror = (e) => {
			const err = new Error(e.message || 'Mesin model berhenti tiba-tiba.');
			for (const p of this.#pending.values()) p.reject(err);
			this.#pending.clear();
		};
		this.#worker = w;
		return w;
	}

	#call(req: WithoutId<BgRequest>, transfer: Transferable[] = []): Promise<BgResponse> {
		const id = this.#nextId++;
		const w = this.#ensure();
		return new Promise((resolve, reject) => {
			this.#pending.set(id, { resolve, reject });
			w.postMessage({ ...req, id }, transfer);
		});
	}

	async load(model: Uint8Array, wasmUrl: string): Promise<void> {
		// Salinan dikirim, bukan dipindahkan, supaya isi cache di pemanggil tetap utuh.
		const copy = model.slice();
		const r = await this.#call({ type: 'load', model: copy, wasmUrl }, [copy.buffer]);
		if (!r.ok) throw new Error(r.error);
	}

	async run(input: Float32Array, size: number): Promise<Float32Array> {
		const r = await this.#call({ type: 'run', input, size }, [input.buffer]);
		if (!r.ok) throw new Error(r.error);
		if (r.type !== 'result') throw new Error('Jawaban mesin tidak dikenali.');
		return r.output;
	}

	dispose() {
		this.#worker?.terminate();
		this.#worker = undefined;
		const err = new Error('Dibatalkan.');
		for (const p of this.#pending.values()) p.reject(err);
		this.#pending.clear();
	}
}
