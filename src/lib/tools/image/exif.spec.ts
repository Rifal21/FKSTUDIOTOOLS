import { describe, expect, it } from 'vitest';
import { formatGps, hasStrippable, imageKind, readExif, stripJpeg, stripPng } from './exif.js';

const enc = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

class Writer {
	buf: number[] = [];
	constructor(public little: boolean) {}
	u16(v: number) {
		const a = [v >> 8, v & 255];
		this.buf.push(...(this.little ? a.reverse() : a));
	}
	u32(v: number) {
		const a = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
		this.buf.push(...(this.little ? a.reverse() : a));
	}
	bytes() {
		return new Uint8Array(this.buf);
	}
}

/**
 * EXIF contoh: IFD0 (Make, Model, Orientation, Software, ExifIFD, GPS), ExifIFD (DateTimeOriginal),
 * GPS IFD (S 6 derajat 12 menit, E 106 derajat 49 menit 59,76 detik). Data lebih dari 4 byte diletakkan di area data sesudah IFD.
 */
function exifJpeg(little = true, orientation = 6) {
	const make = 'Contoh\0';
	const model = 'Contoh X1\0';
	const software = 'Editor 1.0\0';
	const when = '2024:05:01 10:20:30\0';
	const ifd0At = 8;
	const ifd0Len = 2 + 6 * 12 + 4;
	const exifAt = ifd0At + ifd0Len;
	const exifLen = 2 + 12 + 4;
	const gpsAt = exifAt + exifLen;
	const gpsLen = 2 + 4 * 12 + 4;
	let data = gpsAt + gpsLen;
	const place = (len: number) => {
		const at = data;
		data += len;
		return at;
	};
	const at = {
		make: place(make.length),
		model: place(model.length),
		software: place(software.length),
		when: place(when.length),
		lat: place(24),
		lon: place(24)
	};
	const w = new Writer(little);
	w.buf.push(...(little ? [0x49, 0x49] : [0x4d, 0x4d]));
	w.u16(0x2a);
	w.u32(ifd0At);
	const e = (tag: number, type: number, count: number, value: number, inline = false) => {
		w.u16(tag);
		w.u16(type);
		w.u32(count);
		if (inline && type === 3) {
			w.u16(value);
			w.u16(0);
		} else if (inline && type === 2) {
			w.buf.push(value, 0, 0, 0);
		} else {
			w.u32(value);
		}
	};
	w.u16(6);
	e(0x010f, 2, make.length, at.make);
	e(0x0110, 2, model.length, at.model);
	e(0x0112, 3, 1, orientation, true);
	e(0x0131, 2, software.length, at.software);
	e(0x8769, 4, 1, exifAt);
	e(0x8825, 4, 1, gpsAt);
	w.u32(0);
	w.u16(1);
	e(0x9003, 2, when.length, at.when);
	w.u32(0);
	w.u16(4);
	e(1, 2, 2, 'S'.charCodeAt(0), true);
	e(2, 5, 3, at.lat);
	e(3, 2, 2, 'E'.charCodeAt(0), true);
	e(4, 5, 3, at.lon);
	w.u32(0);
	for (const s of [make, model, software, when]) w.buf.push(...enc(s));
	const rat = (n: number, d = 1) => {
		w.u32(n);
		w.u32(d);
	};
	rat(6);
	rat(12);
	rat(0);
	rat(106);
	rat(49);
	rat(5976, 100); // 106 + 49/60 + 59.76/3600 = 106.8166
	const body = w.bytes();
	const app1 = [...enc('Exif'), 0, 0, ...body];
	const len = app1.length + 2;
	return [0xff, 0xe1, len >> 8, len & 255, ...app1];
}

function jpeg(...segments: number[][]) {
	const scan = [0xff, 0xda, 0x00, 0x04, 0x01, 0x02, 0x11, 0x22, 0x33, 0xff, 0xd9];
	return new Uint8Array([0xff, 0xd8, ...segments.flat(), ...scan]);
}

const app = (marker: number, payload: string) => {
	const body = enc(payload);
	const len = body.length + 2;
	return [0xff, marker, len >> 8, len & 255, ...body];
};

describe('imageKind', () => {
	it('mengenali JPEG, PNG, WebP, dan lainnya dari tanda tangan berkas', () => {
		expect(imageKind(new Uint8Array([0xff, 0xd8, 0xff]))).toBe('jpeg');
		expect(imageKind(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe('png');
		expect(imageKind(new Uint8Array([...enc('RIFF'), 0, 0, 0, 0, ...enc('WEBP')]))).toBe('webp');
		expect(imageKind(new Uint8Array([1, 2, 3]))).toBe('other');
	});
});

describe('readExif', () => {
	for (const little of [true, false]) {
		it(`membaca kamera, waktu, perangkat lunak, orientasi, dan lokasi (${little ? 'little' : 'big'}-endian)`, () => {
			const info = readExif(jpeg(exifJpeg(little, 6)));
			expect(info).not.toBeNull();
			expect(info!.camera).toBe('Contoh X1');
			expect(info!.software).toBe('Editor 1.0');
			expect(info!.orientation).toBe(6);
			expect(info!.takenAt).toBe('2024-05-01 10:20:30');
			expect(info!.gps!.lat).toBeCloseTo(-6.2, 5);
			expect(info!.gps!.lon).toBeCloseTo(106 + 49 / 60 + 59.76 / 3600, 5);
			expect(formatGps(info!.gps!)).toBe('-6.20000, 106.83327');
		});
	}
	it('JPEG tanpa EXIF mengembalikan null', () => {
		expect(readExif(jpeg(app(0xe0, 'JFIF\0')))).toBeNull();
	});
	it('data rusak tidak pernah melempar galat', () => {
		const seg = exifJpeg();
		const cut = new Uint8Array([0xff, 0xd8, ...seg.slice(0, 40)]);
		expect(() => readExif(cut)).not.toThrow();
		expect(() => readExif(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff]))).not.toThrow();
		const garbage = new Uint8Array(200).map((_, i) => (i * 37) & 255);
		garbage[0] = 0xff;
		garbage[1] = 0xd8;
		expect(() => readExif(garbage)).not.toThrow();
	});
	it('PNG tidak dianggap punya EXIF JPEG', () => {
		expect(readExif(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]))).toBeNull();
	});
});

describe('stripJpeg', () => {
	const icc = app(0xe2, 'ICC_PROFILE\0\x01\x01abc');
	it('membuang EXIF, XMP, IPTC, dan komentar, menyisakan JFIF, ICC, dan piksel', () => {
		const src = jpeg(
			app(0xe0, 'JFIF\0'),
			exifJpeg(),
			app(0xe1, 'http://ns.adobe.com/xap/1.0/\0<xmp/>'),
			icc,
			app(0xed, 'Photoshop 3.0\0'),
			app(0xfe, 'komentar rahasia')
		);
		expect(hasStrippable(src)).toBe(true);
		const out = stripJpeg(src);
		expect(readExif(out)).toBeNull();
		const text = String.fromCharCode(...out);
		expect(text).not.toContain('Exif');
		expect(text).not.toContain('xmp');
		expect(text).not.toContain('Photoshop');
		expect(text).not.toContain('rahasia');
		expect(text).toContain('JFIF');
		expect(text).toContain('ICC_PROFILE');
		// data piksel (SOS sampai EOI, 11 byte pada contoh ini) utuh
		expect(Array.from(out.slice(-11))).toEqual(Array.from(src.slice(-11)));
		expect(out[0]).toBe(0xff);
		expect(out[1]).toBe(0xd8);
		expect(out[out.length - 2]).toBe(0xff);
		expect(out[out.length - 1]).toBe(0xd9);
	});
	it('berkas yang sudah bersih tidak berubah dan tidak ditandai bisa dibersihkan', () => {
		const clean = jpeg(app(0xe0, 'JFIF\0'));
		expect(hasStrippable(clean)).toBe(false);
		expect(Array.from(stripJpeg(clean))).toEqual(Array.from(clean));
	});
});

describe('stripPng', () => {
	const crc = [0, 0, 0, 0];
	const chunk = (type: string, data: number[]) => [
		(data.length >>> 24) & 255,
		(data.length >>> 16) & 255,
		(data.length >>> 8) & 255,
		data.length & 255,
		...enc(type),
		...data,
		...crc
	];
	const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

	it('membuang teks, eXIf, dan waktu; chunk penting dan warna tetap', () => {
		const src = new Uint8Array([
			...sig,
			...chunk('IHDR', new Array<number>(13).fill(0)),
			...chunk('sRGB', [0]),
			...chunk('tEXt', enc('Author\0Rahasia')),
			...chunk('eXIf', [1, 2, 3, 4]),
			...chunk('tIME', new Array<number>(7).fill(1)),
			...chunk('iTXt', enc('XML:com.adobe.xmp\0')),
			...chunk('IDAT', [9, 9, 9]),
			...chunk('IEND', [])
		]);
		expect(hasStrippable(src)).toBe(true);
		const out = stripPng(src);
		const text = String.fromCharCode(...out);
		for (const gone of ['tEXt', 'eXIf', 'tIME', 'iTXt', 'Rahasia'])
			expect(text).not.toContain(gone);
		for (const stays of ['IHDR', 'sRGB', 'IDAT', 'IEND']) expect(text).toContain(stays);
		expect(out.length).toBeLessThan(src.length);
	});
	it('PNG bersih tidak berubah', () => {
		const clean = new Uint8Array([
			...sig,
			...chunk('IHDR', new Array<number>(13).fill(0)),
			...chunk('IDAT', [1]),
			...chunk('IEND', [])
		]);
		expect(hasStrippable(clean)).toBe(false);
		expect(Array.from(stripPng(clean))).toEqual(Array.from(clean));
	});
});
