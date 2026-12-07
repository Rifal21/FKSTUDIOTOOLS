// Membuat CHANGELOG.md dari src/lib/changelog.json, satu-satunya sumber catatan perubahan.
// Jalankan: npm run changelog
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** @typedef {'baru' | 'diubah' | 'dihapus' | 'diperbaiki'} ChangeType */
/** @typedef {'web' | 'desktop' | 'semua'} ChangeScope */
/** @typedef {{ type: ChangeType, scope: ChangeScope, text: string }} Change */
/** @typedef {{ version: string, date: string, title: string, summary: string, changes: Change[] }} Release */

/** @type {ChangeType[]} */
const TYPE_ORDER = ['baru', 'diubah', 'dihapus', 'diperbaiki'];
/** @type {Record<ChangeType, string>} */
const TYPE_LABEL = { baru: 'Baru', diubah: 'Diubah', dihapus: 'Dihapus', diperbaiki: 'Diperbaiki' };
/** @type {Record<ChangeScope, string>} */
const SCOPE_LABEL = { web: 'Web', desktop: 'Desktop', semua: 'Web dan desktop' };

/** @param {Release[]} releases */
export function renderChangelog(releases) {
	const out = [
		'# Perubahan',
		'',
		'Catatan perubahan FKStudio Tools. Berkas ini dibuat otomatis dari `src/lib/changelog.json`; ubah sumbernya, lalu jalankan `npm run changelog`.',
		''
	];
	for (const r of releases) {
		out.push(`## ${r.version} (${r.date})`, '', `**${r.title}.** ${r.summary}`, '');
		for (const type of TYPE_ORDER) {
			const items = r.changes.filter((c) => c.type === type);
			if (!items.length) continue;
			out.push(`### ${TYPE_LABEL[type]}`, '');
			for (const c of items) out.push(`- ${SCOPE_LABEL[c.scope]}: ${c.text}`);
			out.push('');
		}
	}
	return out.join('\n').replace(/\n+$/, '\n');
}

const root = new URL('../', import.meta.url);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	/** @type {Release[]} */
	const releases = JSON.parse(readFileSync(new URL('src/lib/changelog.json', root), 'utf8'));
	writeFileSync(new URL('CHANGELOG.md', root), renderChangelog(releases));
	console.log(`CHANGELOG.md ditulis (${releases.length} rilis).`);
}
