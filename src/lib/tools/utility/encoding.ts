export function toBase64(text: string, urlSafe = false): string {
	const bytes = new TextEncoder().encode(text);
	let bin = '';
	for (let i = 0; i < bytes.length; i += 0x8000) {
		bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
	}
	const b64 = btoa(bin);
	return urlSafe ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b64;
}

export function fromBase64(input: string): string {
	let s = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
	if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s) || s.length % 4 === 1) {
		throw new Error('Input bukan Base64 yang valid.');
	}
	s = s.padEnd(Math.ceil(s.length / 4) * 4, '=');
	const bin = atob(s);
	const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
	try {
		return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
	} catch {
		throw new Error('Hasil decode bukan teks UTF-8 (mungkin data biner).');
	}
}

export type UrlMode = 'component' | 'full';

export function urlEncode(text: string, mode: UrlMode = 'component') {
	return mode === 'component' ? encodeURIComponent(text) : encodeURI(text);
}

export function urlDecode(text: string, mode: UrlMode = 'component') {
	try {
		return mode === 'component' ? decodeURIComponent(text) : decodeURI(text);
	} catch {
		throw new Error('Teks mengandung escape persen (%) yang tidak valid.');
	}
}
