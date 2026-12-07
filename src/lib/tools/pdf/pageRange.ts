/**
 * Urai "1-3, 5, 8-" menjadi daftar halaman (basis 1), urutan dipertahankan.
 * Kosong = semua halaman. "8-" berarti sampai halaman terakhir.
 */
export function parsePageRanges(input: string, total: number): number[] {
	if (!input.trim()) return Array.from({ length: total }, (_, i) => i + 1);
	const pages: number[] = [];
	for (const raw of input.split(',')) {
		const token = raw.trim();
		if (!token) continue;
		const m = token.match(/^(\d+)(?:\s*-\s*(\d*))?$/);
		if (!m) throw new Error(`Rentang tidak valid: "${token}"`);
		const a = Number(m[1]);
		const isRange = token.includes('-');
		const b = isRange ? (m[2] ? Number(m[2]) : total) : a;
		if (a < 1 || b < 1 || a > total || b > total) {
			throw new Error(`Halaman di luar jangkauan (dokumen punya ${total} halaman): "${token}"`);
		}
		if (a > b) throw new Error(`Rentang terbalik: "${token}"`);
		for (let p = a; p <= b; p++) pages.push(p);
	}
	if (!pages.length) throw new Error('Tidak ada halaman yang dipilih.');
	return pages;
}
