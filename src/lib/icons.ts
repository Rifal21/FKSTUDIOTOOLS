/**
 * Ikon menu, digambar sendiri di kotak 24x24. Bentuknya dua lapis: garis tegas dan, bila ada,
 * bidang tipis berwarna sama (`soft`) supaya tiap ikon punya bobot tanpa memakai warna tambahan.
 * Pilihan gambar mengikuti arti fiturnya (gembok untuk kunci, pelampung untuk perbaiki).
 */
export interface IconShape {
	/** Bidang tipis dengan garis tepi. */
	soft?: string[];
	/** Garis saja. */
	d?: string[];
	/** Titik penuh [x, y]. */
	dots?: [number, number][];
	/** Lingkaran bergaris [cx, cy, r]. */
	ring?: [number, number, number][];
}

export const ICONS = {
	home: { soft: ['M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z'] },
	grid: { soft: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'] },
	list: {
		d: ['M9 6h11', 'M9 12h11', 'M9 18h11'],
		dots: [
			[4.5, 6],
			[4.5, 12],
			[4.5, 18]
		]
	},
	book: {
		soft: ['M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z'],
		d: ['M5 17a3 3 0 0 1 3-3h11']
	},
	shield: { soft: ['M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z'], d: ['M9 12l2 2 4-4'] },
	image: {
		soft: ['M4 5h16v14H4z'],
		d: ['M4 16l5-5 4 4 3-3 4 4'],
		dots: [[15.5, 9.5]]
	},
	file: { soft: ['M6 3h8l5 5v13H6z'], d: ['M14 3v5h5', 'M9 13h6', 'M9 17h6'] },
	pages: {
		soft: ['M8 7h10v14H8z'],
		d: ['M6 17H4V3h10v2', 'M11 12h4', 'M11 16h4']
	},
	table: { soft: ['M4 5h16v14H4z'], d: ['M4 10h16', 'M10 5v14'] },
	play: { soft: ['M3 5h18v14H3z'], d: ['M10 9l5 3-5 3z'] },
	sliders: {
		d: ['M4 7h8', 'M18 7h2', 'M4 17h2', 'M12 17h8'],
		ring: [
			[15, 7, 2.5],
			[9, 17, 2.5]
		]
	},
	convert: { d: ['M4 8h13', 'M13 4l4 4-4 4', 'M20 16H7', 'M11 12l-4 4 4 4'] },
	layers: { soft: ['M12 3l9 5-9 5-9-5z'], d: ['M3 13l9 5 9-5', 'M3 17.5l9 5 9-5'] },
	scan: {
		d: [
			'M4 8V5a1 1 0 0 1 1-1h3',
			'M16 4h3a1 1 0 0 1 1 1v3',
			'M20 16v3a1 1 0 0 1-1 1h-3',
			'M8 20H5a1 1 0 0 1-1-1v-3',
			'M8 9h8',
			'M8 12h8',
			'M8 15h5'
		]
	},
	resize: { d: ['M14 4h6v6', 'M20 4l-7 7', 'M10 20H4v-6', 'M4 20l7-7'] },
	compress: { d: ['M20 10h-6V4', 'M14 10l7-7', 'M4 14h6v6', 'M10 14l-7 7'] },
	crop: { d: ['M7 3v14h14', 'M3 7h14v14'] },
	rotate: { d: ['M20 12a8 8 0 1 1-2.5-5.8', 'M20 4v5h-5'] },
	droplet: { soft: ['M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z'] },
	info: { soft: [], ring: [[12, 12, 9]], d: ['M12 11v5'], dots: [[12, 8]] },
	split: { d: ['M12 4v16', 'M8 8l-4 4 4 4', 'M16 8l4 4-4 4'] },
	merge: { d: ['M4 6h6l4 6', 'M4 18h6l4-6', 'M14 12h6', 'M17 9l3 3-3 3'] },
	sort: { d: ['M8 4v16', 'M4 16l4 4 4-4', 'M16 20V4', 'M12 8l4-4 4 4'] },
	text: { d: ['M4 6h16', 'M4 12h16', 'M4 18h10'] },
	download: { d: ['M12 3v12', 'M7 10l5 5 5-5', 'M5 21h14'] },
	order: {
		d: ['M10 6h10', 'M10 12h10', 'M10 18h10', 'M4 4.5l1.5-1V9', 'M3.5 13h3l-3 4h3']
	},
	pen: {
		soft: ['M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19z'],
		d: ['M14 7l3 3', 'M12 21h8']
	},
	lock: { soft: ['M5 11h14v9H5z'], d: ['M8 11V8a4 4 0 0 1 8 0v3'] },
	lifebuoy: {
		ring: [
			[12, 12, 9],
			[12, 12, 3.5]
		],
		d: ['M5.6 5.6l3.9 3.9', 'M14.5 14.5l3.9 3.9', 'M18.4 5.6l-3.9 3.9', 'M9.5 14.5l-3.9 3.9']
	},
	braces: {
		d: [
			'M9 4H8a2 2 0 0 0-2 2v3a2 2 0 0 1-2 2 2 2 0 0 1 2 2v3a2 2 0 0 0 2 2h1',
			'M15 4h1a2 2 0 0 1 2 2v3a2 2 0 0 0 2 2 2 2 0 0 0-2 2v3a2 2 0 0 1-2 2h-1'
		]
	},
	markdown: {
		soft: ['M3 5h18v14H3z'],
		d: ['M7 15V9l2.5 3L12 9v6', 'M17 9v6', 'M15 13l2 2 2-2']
	},
	compare: { soft: ['M3 5h8v14H3z'], d: ['M13 5h8v14h-8z', 'M6 10h2', 'M16 10h2'] },
	type: { d: ['M5 6V4h14v2', 'M12 4v16', 'M9 20h6'] },
	wave: { d: ['M4 10v4', 'M8 7v10', 'M12 4v16', 'M16 8v8', 'M20 10v4'] },
	video: { soft: ['M3 7h12v10H3z'], d: ['M15 11l6-3v8l-6-3'] },
	loop: {
		d: ['M17 3l3 3-3 3', 'M4 11V9a3 3 0 0 1 3-3h13', 'M7 21l-3-3 3-3', 'M20 13v2a3 3 0 0 1-3 3H4']
	},
	captions: { soft: ['M3 6h18v12H3z'], d: ['M7 11h3', 'M14 11h3', 'M7 14.5h6'] },
	timer: { ring: [[12, 13.5, 7.5]], d: ['M12 10v4l2.5 1.5', 'M9.5 3h5'] },
	qr: {
		soft: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z'],
		d: ['M14 14h3v3', 'M20 14v.01', 'M14 20h.01', 'M17 20h3v-3']
	},
	camera: { soft: ['M4 8h3l2-3h6l2 3h3v11H4z'], ring: [[12, 13, 3.5]] },
	code: { d: ['M8 8l-4 4 4 4', 'M16 8l4 4-4 4', 'M13.5 5l-3 14'] },
	link: {
		d: [
			'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1',
			'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'
		]
	},
	hash: { d: ['M5 9h14', 'M5 15h14', 'M10 4L8 20', 'M16 4l-2 16'] },
	id: {
		soft: ['M3 6h18v12H3z'],
		ring: [[9, 11, 2]],
		d: ['M5.5 16c.5-2 2-3 3.5-3s3 1 3.5 3', 'M15 10h3', 'M15 14h3']
	},
	palette: {
		soft: ['M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s0-2 1.5-2h2a4 4 0 0 0 4-4c0-5-4-10-9-10z'],
		dots: [
			[8, 11],
			[11, 7.5],
			[16, 9]
		]
	},
	cutout: {
		soft: ['M7 19a5 5 0 0 1 10 0z'],
		ring: [[12, 10, 2.6]],
		d: [
			'M4 8V5a1 1 0 0 1 1-1h3',
			'M16 4h3a1 1 0 0 1 1 1v3',
			'M20 16v3a1 1 0 0 1-1 1h-3',
			'M8 20H5a1 1 0 0 1-1-1v-3'
		]
	},
	ruler: { soft: ['M3 8h18v8H3z'], d: ['M7 8v3', 'M11 8v4', 'M15 8v3', 'M19 8v4'] }
} satisfies Record<string, IconShape>;

export type IconName = keyof typeof ICONS;

export const CATEGORY_ICON = {
	image: 'image',
	pdf: 'file',
	document: 'pages',
	data: 'table',
	media: 'play',
	utility: 'sliders'
} satisfies Record<string, IconName>;

export const TOOL_ICON = {
	'image-converter': 'convert',
	ocr: 'scan',
	'image-resize': 'resize',
	'image-compress': 'compress',
	'image-crop': 'crop',
	'image-rotate': 'rotate',
	'image-watermark': 'droplet',
	'image-exif': 'info',
	'image-remove-bg': 'cutout',
	'image-converter-all': 'layers',
	'image-resize-batch': 'layers',
	'pdf-merge': 'merge',
	'pdf-split': 'split',
	'pdf-organize': 'sort',
	'pdf-to-image': 'image',
	'image-to-pdf': 'file',
	'pdf-to-text': 'text',
	'pdf-page-numbers': 'order',
	'pdf-watermark': 'droplet',
	'pdf-sign': 'pen',
	'office-to-pdf': 'pages',
	'pdf-compress': 'compress',
	'document-converter': 'convert',
	'pdf-to-word': 'convert',
	'pdf-protect': 'lock',
	'pdf-to-image-hd': 'image',
	'pdf-extract-images': 'download',
	'pdf-repair': 'lifebuoy',
	'data-converter': 'table',
	'json-formatter': 'braces',
	markdown: 'markdown',
	'text-diff': 'compare',
	'text-tools': 'type',
	'audio-converter': 'wave',
	'video-converter': 'video',
	'video-to-gif': 'loop',
	'subtitle-converter': 'captions',
	'media-fast': 'timer',
	'qr-generator': 'qr',
	'qr-reader': 'camera',
	base64: 'code',
	'url-encode': 'link',
	hash: 'hash',
	uuid: 'id',
	color: 'palette',
	units: 'ruler'
} satisfies Record<string, IconName>;

/** Ikon tool; tool yang belum punya ikon memakai ikon kategorinya. */
export function iconForTool(slug: string, category: keyof typeof CATEGORY_ICON): IconName {
	return (TOOL_ICON as Record<string, IconName>)[slug] ?? CATEGORY_ICON[category];
}
