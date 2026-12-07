export interface JsonOptions {
	mode: 'format' | 'minify';
	/** Jumlah spasi, atau 'tab'. */
	indent: 2 | 4 | 'tab';
	sortKeys: boolean;
}

function sortDeep(v: unknown): unknown {
	if (Array.isArray(v)) return v.map(sortDeep);
	if (v && typeof v === 'object') {
		return Object.fromEntries(
			Object.entries(v as Record<string, unknown>)
				.sort(([a], [b]) => a.localeCompare(b))
				.map(([k, val]) => [k, sortDeep(val)])
		);
	}
	return v;
}

/** Ubah pesan SyntaxError bawaan menjadi pesan dengan posisi baris/kolom bila tersedia. */
function describeError(text: string, e: unknown): string {
	const msg = e instanceof Error ? e.message : String(e);
	const pos = msg.match(/position (\d+)/);
	if (pos) {
		const before = text.slice(0, Number(pos[1]));
		const line = before.split('\n').length;
		const col = before.length - before.lastIndexOf('\n');
		return `${msg} (baris ${line}, kolom ${col})`;
	}
	const lc = msg.match(/line (\d+) column (\d+)/);
	return lc ? `${msg} (baris ${lc[1]}, kolom ${lc[2]})` : msg;
}

export function processJson(text: string, o: JsonOptions): string {
	let value: unknown;
	try {
		value = JSON.parse(text);
	} catch (e) {
		throw new Error(describeError(text, e), { cause: e });
	}
	if (o.sortKeys) value = sortDeep(value);
	if (o.mode === 'minify') return JSON.stringify(value);
	return JSON.stringify(value, null, o.indent === 'tab' ? '\t' : o.indent);
}
