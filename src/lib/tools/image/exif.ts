/**
 * Membaca metadata EXIF dari JPEG dan membuangnya tanpa mengubah piksel.
 * JPEG dan PNG dibersihkan dengan menyaring segmen/chunk (lossless). Format lain
 * dikerjakan lewat gambar ulang di tool-nya.
 */

export type ImageKind = 'jpeg' | 'png' | 'webp' | 'other';

export interface ExifInfo {
	camera?: string;
	lens?: string;
	takenAt?: string;
	software?: string;
	/** 1 = tegak. Nilai lain berarti foto disimpan miring dan dibenarkan lewat tag ini. */
	orientation: number;
	gps?: { lat: number; lon: number };
}

export function imageKind(b: Uint8Array): ImageKind {
	if (b[0] === 0xff && b[1] === 0xd8) return 'jpeg';
	if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
	if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'webp';
	return 'other';
}

const ascii = (b: Uint8Array, at: number, len: number) =>
	String.fromCharCode(...b.subarray(at, at + len));

/** Daftar segmen JPEG sampai SOS: [penanda, awal, akhir) termasuk header. */
function jpegSegments(b: Uint8Array) {
	const segs: { marker: number; start: number; end: number }[] = [];
	let i = 2;
	while (i + 3 < b.length) {
		if (b[i] !== 0xff) break;
		const marker = b[i + 1];
		if (marker === 0xff) {
			i++;
			continue;
		}
		if (marker === 0xda || marker === 0xd9) break;
		if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
			segs.push({ marker, start: i, end: i + 2 });
			i += 2;
			continue;
		}
		const len = (b[i + 2] << 8) | b[i + 3];
		if (len < 2 || i + 2 + len > b.length) break;
		segs.push({ marker, start: i, end: i + 2 + len });
		i += 2 + len;
	}
	return { segs, scanStart: i };
}

export function readExif(b: Uint8Array): ExifInfo | null {
	if (imageKind(b) !== 'jpeg') return null;
	try {
		const { segs } = jpegSegments(b);
		for (const s of segs) {
			if (s.marker === 0xe1 && ascii(b, s.start + 4, 6) === 'Exif\0\0') {
				return parseTiff(b.subarray(s.start + 10, s.end));
			}
		}
	} catch {
		/* metadata rusak: dianggap tidak ada */
	}
	return null;
}

const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

function parseTiff(t: Uint8Array): ExifInfo | null {
	if (t.length < 8) return null;
	const little = t[0] === 0x49 && t[1] === 0x49;
	if (!little && !(t[0] === 0x4d && t[1] === 0x4d)) return null;
	const dv = new DataView(t.buffer, t.byteOffset, t.byteLength);
	const u16 = (o: number) => dv.getUint16(o, little);
	const u32 = (o: number) => dv.getUint32(o, little);
	if (u16(2) !== 0x2a) return null;

	type Entry = { type: number; count: number; at: number };
	const readIfd = (offset: number): Map<number, Entry> => {
		const map = new Map<number, Entry>();
		if (offset < 8 || offset + 2 > t.length) return map;
		const n = Math.min(u16(offset), 512);
		for (let k = 0; k < n; k++) {
			const e = offset + 2 + k * 12;
			if (e + 12 > t.length) break;
			const type = u16(e + 2);
			const count = u32(e + 4);
			const size = (TYPE_SIZE[type] ?? 1) * count;
			const at = size <= 4 ? e + 8 : u32(e + 8);
			if (at + size > t.length) continue;
			map.set(u16(e), { type, count, at });
		}
		return map;
	};
	const text = (e?: Entry) => {
		if (!e || e.type !== 2) return undefined;
		const raw = ascii(t, e.at, e.count).replace(/\0.*$/s, '').trim();
		return raw || undefined;
	};
	const num = (e?: Entry) =>
		e && e.type === 3 ? u16(e.at) : e && e.type === 4 ? u32(e.at) : undefined;
	const rationals = (e?: Entry) => {
		if (!e || (e.type !== 5 && e.type !== 10)) return [];
		return Array.from({ length: e.count }, (_, k) => {
			const den = u32(e.at + k * 8 + 4);
			return den ? u32(e.at + k * 8) / den : 0;
		});
	};

	const ifd0 = readIfd(u32(4));
	const make = text(ifd0.get(0x010f));
	const model = text(ifd0.get(0x0110));
	const info: ExifInfo = {
		orientation: num(ifd0.get(0x0112)) ?? 1,
		software: text(ifd0.get(0x0131)),
		camera:
			[make, model && make && model.startsWith(make) ? model.slice(make.length).trim() : model]
				.filter(Boolean)
				.join(' ') || undefined
	};

	const exifPtr = num(ifd0.get(0x8769));
	if (exifPtr) {
		const exif = readIfd(exifPtr);
		const when = text(exif.get(0x9003)) ?? text(exif.get(0x9004));
		if (when) info.takenAt = when.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');
		info.lens = text(exif.get(0xa434));
	}
	if (!info.takenAt) {
		const when = text(ifd0.get(0x0132));
		if (when) info.takenAt = when.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');
	}

	const gpsPtr = num(ifd0.get(0x8825));
	if (gpsPtr) {
		const gps = readIfd(gpsPtr);
		const dms = (v: number[]) => (v.length === 3 ? v[0] + v[1] / 60 + v[2] / 3600 : Number.NaN);
		const lat = dms(rationals(gps.get(2)));
		const lon = dms(rationals(gps.get(4)));
		if (Number.isFinite(lat) && Number.isFinite(lon)) {
			info.gps = {
				lat: text(gps.get(1)) === 'S' ? -lat : lat,
				lon: text(gps.get(3)) === 'W' ? -lon : lon
			};
		}
	}
	return info;
}

/** Satu baris ringkas untuk lokasi: "-6.20000, 106.81667". */
export const formatGps = (g: { lat: number; lon: number }) =>
	`${g.lat.toFixed(5)}, ${g.lon.toFixed(5)}`;

// ---------- Membuang metadata ----------

function concat(parts: Uint8Array[]) {
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let at = 0;
	for (const p of parts) {
		out.set(p, at);
		at += p.length;
	}
	return out;
}

/** JPEG tanpa EXIF, XMP, IPTC, dan komentar. Profil warna ICC dan data piksel dibiarkan utuh. */
export function stripJpeg(b: Uint8Array): Uint8Array {
	const { segs, scanStart } = jpegSegments(b);
	const keep: Uint8Array[] = [b.subarray(0, 2)];
	for (const s of segs) {
		const m = s.marker;
		const isIcc = m === 0xe2 && ascii(b, s.start + 4, 11) === 'ICC_PROFILE';
		const drop =
			m === 0xe1 || (m >= 0xe3 && m <= 0xed) || m === 0xef || m === 0xfe || (m === 0xe2 && !isIcc);
		if (!drop) keep.push(b.subarray(s.start, s.end));
	}
	keep.push(b.subarray(scanStart));
	return concat(keep);
}

const PNG_KEEP = new Set([
	'IHDR',
	'PLTE',
	'IDAT',
	'IEND',
	'tRNS',
	'gAMA',
	'cHRM',
	'sRGB',
	'iCCP',
	'sBIT',
	'bKGD',
	'hIST',
	'pHYs',
	'sPLT',
	'acTL',
	'fcTL',
	'fdAT'
]);

/** PNG tanpa teks, eXIf, dan waktu. Chunk penting dan profil warna tetap ada. */
export function stripPng(b: Uint8Array): Uint8Array {
	const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
	const keep: Uint8Array[] = [b.subarray(0, 8)];
	let i = 8;
	while (i + 12 <= b.length) {
		const len = dv.getUint32(i);
		const end = i + 12 + len;
		if (end > b.length) break;
		const type = ascii(b, i + 4, 4);
		const critical = type.charCodeAt(0) >= 0x41 && type.charCodeAt(0) <= 0x5a;
		if (PNG_KEEP.has(type) || critical) keep.push(b.subarray(i, end));
		i = end;
	}
	return concat(keep);
}

/** True bila membuang metadata benar-benar mengubah berkas (ada sesuatu yang dibuang). */
export function hasStrippable(b: Uint8Array): boolean {
	const kind = imageKind(b);
	if (kind === 'jpeg') return stripJpeg(b).length < b.length;
	if (kind === 'png') return stripPng(b).length < b.length;
	return false;
}
