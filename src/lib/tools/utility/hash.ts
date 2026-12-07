import { md5 } from './md5';

export const ALGORITHMS = ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
export type Algorithm = (typeof ALGORITHMS)[number];

const hex = (buf: ArrayBuffer) =>
	Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');

export async function hashBytes(bytes: Uint8Array): Promise<Record<Algorithm, string>> {
	const data = bytes.slice();
	const [s1, s256, s384, s512] = await Promise.all(
		(['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const).map((a) => crypto.subtle.digest(a, data))
	);
	return {
		MD5: md5(bytes),
		'SHA-1': hex(s1),
		'SHA-256': hex(s256),
		'SHA-384': hex(s384),
		'SHA-512': hex(s512)
	};
}
