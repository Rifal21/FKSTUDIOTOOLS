import { listEngines, type EngineStatus } from '#lib/platform.js';

/** Status program sistem yang dipakai bersama oleh sidebar, bilah status, dan beranda desktop. */
export const engineState = $state<{
	list: EngineStatus[] | null;
	loading: boolean;
	error: string;
}>({ list: null, loading: false, error: '' });

export async function loadEngines(fresh = false) {
	engineState.loading = true;
	engineState.error = '';
	try {
		engineState.list = await listEngines(fresh);
	} catch (e) {
		engineState.error = e instanceof Error ? e.message : 'Gagal memeriksa program.';
	} finally {
		engineState.loading = false;
	}
}

export const missingCount = () => engineState.list?.filter((e) => !e.found).length ?? 0;
