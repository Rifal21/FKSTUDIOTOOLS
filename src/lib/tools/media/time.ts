/** "90", "1:30", "01:02:03.5" → detik. Kosong atau tidak valid → null. */
export function parseTime(input: string): number | null {
	const s = input.trim();
	if (!s) return null;
	const parts = s.split(':');
	if (parts.length > 3 || parts.some((p) => !/^\d+(\.\d+)?$/.test(p))) return null;
	return parts.reduce((acc, p) => acc * 60 + Number(p), 0);
}
