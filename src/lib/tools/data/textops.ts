export interface TextStats {
	chars: number;
	charsNoSpace: number;
	words: number;
	lines: number;
	sentences: number;
	paragraphs: number;
	readingMinutes: number;
}

export function textStats(text: string): TextStats {
	const trimmed = text.trim();
	const words = trimmed ? trimmed.split(/\s+/).length : 0;
	return {
		chars: [...text].length,
		charsNoSpace: [...text.replace(/\s/g, '')].length,
		words,
		lines: text ? text.split(/\r?\n/).length : 0,
		sentences: (trimmed.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? []).filter((s) => s.trim())
			.length,
		paragraphs: trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0,
		readingMinutes: words ? Math.max(1, Math.ceil(words / 200)) : 0
	};
}

export function splitWords(s: string): string[] {
	return s
		.replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
		.split(/[^\p{L}\p{N}]+/u)
		.filter(Boolean);
}

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

export type CaseMode =
	'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant';

export function convertCase(text: string, mode: CaseMode): string {
	switch (mode) {
		case 'upper':
			return text.toUpperCase();
		case 'lower':
			return text.toLowerCase();
		case 'title':
			return text
				.toLowerCase()
				.replace(
					/(^|[\s\-_(["'])(\p{L})/gu,
					(_: string, p: string, c: string) => p + c.toUpperCase()
				);
		case 'sentence':
			return text
				.toLowerCase()
				.replace(
					/(^\s*|[.!?]\s+|\n\s*)(\p{L})/gu,
					(_: string, p: string, c: string) => p + c.toUpperCase()
				);
		case 'camel': {
			const w = splitWords(text);
			return w.map((x, i) => (i ? cap(x) : x.toLowerCase())).join('');
		}
		case 'pascal':
			return splitWords(text).map(cap).join('');
		case 'snake':
			return splitWords(text)
				.map((x) => x.toLowerCase())
				.join('_');
		case 'kebab':
			return splitWords(text)
				.map((x) => x.toLowerCase())
				.join('-');
		case 'constant':
			return splitWords(text)
				.map((x) => x.toUpperCase())
				.join('_');
	}
}

export type LineOp = 'sort-asc' | 'sort-desc' | 'unique' | 'reverse' | 'trim' | 'no-empty';

export function lineOp(text: string, op: LineOp): string {
	const lines = text.split(/\r?\n/);
	const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
	switch (op) {
		case 'sort-asc':
			return [...lines].sort(collator.compare).join('\n');
		case 'sort-desc':
			return [...lines].sort((a, b) => collator.compare(b, a)).join('\n');
		case 'unique':
			return [...new Set(lines)].join('\n');
		case 'reverse':
			return [...lines].reverse().join('\n');
		case 'trim':
			return lines.map((l) => l.trim()).join('\n');
		case 'no-empty':
			return lines.filter((l) => l.trim()).join('\n');
	}
}
