/**
 * Cocokkan file dengan string `accept` gaya <input type="file">:
 * ".pdf", "image/*", "video/mp4", "*\/*", dipisah koma.
 */
export function matchesAccept(file: { name: string; type: string }, accept: string): boolean {
	const tokens = accept
		.split(',')
		.map((s) => s.trim().toLowerCase())
		.filter(Boolean);
	if (!tokens.length) return true;
	const name = file.name.toLowerCase();
	const type = (file.type || '').toLowerCase();
	return tokens.some((t) => {
		if (t === '*' || t === '*/*') return true;
		if (t.startsWith('.')) return name.endsWith(t);
		if (t.endsWith('/*')) return type.startsWith(t.slice(0, -1));
		return type === t;
	});
}
