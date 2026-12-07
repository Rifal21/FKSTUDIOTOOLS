// Menjalankan model ONNX di luar thread utama agar halaman tetap bisa digulir saat model bekerja.
import * as ort from 'onnxruntime-web/wasm';

export type BgRequest =
	| { id: number; type: 'load'; model: Uint8Array; wasmUrl: string }
	| { id: number; type: 'run'; input: Float32Array; size: number };

export type BgResponse =
	| { id: number; ok: true; type: 'loaded' }
	| { id: number; ok: true; type: 'result'; output: Float32Array }
	| { id: number; ok: false; error: string };

// Tipe global tsconfig adalah DOM, sehingga postMessage perlu disempitkan ke versi worker.
const scope = self as unknown as Worker;
let session: ort.InferenceSession | undefined;

self.onmessage = async (e: MessageEvent<BgRequest>) => {
	const req = e.data;
	try {
		if (req.type === 'load') {
			ort.env.wasm.wasmPaths = { wasm: req.wasmUrl };
			// Hosting statis tidak mengirim header isolasi lintas asal, jadi thread tambahan tidak tersedia.
			ort.env.wasm.numThreads = 1;
			// Peringatan bawaan ORT soal bobot tak terpakai muncul sebagai galat di konsol; yang dicatat hanya galat.
			ort.env.logLevel = 'error';
			await session?.release();
			session = await ort.InferenceSession.create(req.model, {
				executionProviders: ['wasm'],
				graphOptimizationLevel: 'all',
				logSeverityLevel: 3
			});
			scope.postMessage({ id: req.id, ok: true, type: 'loaded' } satisfies BgResponse);
			return;
		}
		if (!session) throw new Error('Model belum dimuat.');
		const input = new ort.Tensor('float32', req.input, [1, 3, req.size, req.size]);
		const results = await session.run({ [session.inputNames[0]]: input });
		// Keluaran pertama adalah peta gabungan terbaik pada model keluarga U2-Net.
		const first = results[session.outputNames[0]];
		const output = first.data as Float32Array;
		scope.postMessage({ id: req.id, ok: true, type: 'result', output } satisfies BgResponse, [
			output.buffer
		]);
	} catch (err) {
		const error = err instanceof Error ? err.message : 'Model gagal dijalankan.';
		scope.postMessage({ id: req.id, ok: false, error } satisfies BgResponse);
	}
};
