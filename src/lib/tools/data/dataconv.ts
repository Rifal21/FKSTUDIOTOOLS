import Papa from 'papaparse';
import { dump as yamlDump, load as yamlLoad } from 'js-yaml';

export type DataFormat = 'csv' | 'tsv' | 'json' | 'yaml' | 'xlsx';

export const FORMATS: { id: DataFormat; name: string; ext: string; binary?: boolean }[] = [
	{ id: 'csv', name: 'CSV', ext: 'csv' },
	{ id: 'tsv', name: 'TSV', ext: 'tsv' },
	{ id: 'json', name: 'JSON', ext: 'json' },
	{ id: 'yaml', name: 'YAML', ext: 'yaml' },
	{ id: 'xlsx', name: 'Excel (XLSX)', ext: 'xlsx', binary: true }
];

export function detectFormat(filename: string): DataFormat | null {
	const ext = filename.split('.').pop()?.toLowerCase();
	if (ext === 'yml') return 'yaml';
	if (ext === 'xls') return 'xlsx';
	return FORMATS.find((f) => f.ext === ext)?.id ?? null;
}

type Row = Record<string, unknown>;

export function parseText(text: string, format: DataFormat): unknown {
	switch (format) {
		case 'json':
			return JSON.parse(text);
		case 'yaml':
			return yamlLoad(text);
		case 'csv':
		case 'tsv': {
			const res = Papa.parse<Row>(text.replace(/^\uFEFF/, ''), {
				header: true,
				skipEmptyLines: 'greedy',
				dynamicTyping: true,
				...(format === 'tsv' ? { delimiter: '\t' } : { delimitersToGuess: [',', ';', '|', '\t'] })
			});
			const fatal = res.errors.find((e) => e.type === 'Quotes');
			if (fatal) throw new Error(`CSV tidak valid (baris ${fatal.row ?? '?'}): ${fatal.message}`);
			return res.data;
		}
		default:
			throw new Error(`Format ${format} bukan format teks.`);
	}
}

const isPlainObject = (v: unknown): v is Row =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

/** Ubah struktur apa pun menjadi baris tabel. Nilai bersarang dijadikan string JSON. */
export function toRows(data: unknown): Row[] {
	const list: unknown[] = Array.isArray(data) ? (data as unknown[]) : [data];
	return list.map((item) => {
		if (isPlainObject(item)) return item;
		if (Array.isArray(item)) return Object.fromEntries(item.map((v, i) => [`kolom${i + 1}`, v]));
		return { value: item };
	});
}

const cell = (v: unknown) =>
	v !== null && typeof v === 'object' ? JSON.stringify(v) : (v as string | number | boolean | null);

export function stringifyText(data: unknown, format: DataFormat): string {
	switch (format) {
		case 'json':
			return JSON.stringify(data, null, 2);
		case 'yaml':
			return yamlDump(JSON.parse(JSON.stringify(data ?? null)), { lineWidth: -1 });
		case 'csv':
		case 'tsv': {
			const rows = toRows(data);
			const fields = [...new Set(rows.flatMap((r) => Object.keys(r)))];
			return Papa.unparse(
				{ fields, data: rows.map((r) => fields.map((f) => cell(r[f]))) },
				{ delimiter: format === 'tsv' ? '\t' : ',', newline: '\n' }
			);
		}
		default:
			throw new Error(`Format ${format} bukan format teks.`);
	}
}

export async function parseXlsx(buffer: ArrayBuffer): Promise<Row[]> {
	const XLSX = await import('xlsx');
	const wb = XLSX.read(buffer, { type: 'array' });
	const name = wb.SheetNames[0];
	if (!name) throw new Error('File Excel tidak berisi sheet.');
	return XLSX.utils.sheet_to_json<Row>(wb.Sheets[name], { defval: null });
}

export async function buildXlsx(data: unknown): Promise<Uint8Array> {
	const XLSX = await import('xlsx');
	const rows = toRows(data).map((r) =>
		Object.fromEntries(Object.entries(r).map(([k, v]) => [k, cell(v)]))
	);
	const wb = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Sheet1');
	return new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
}
