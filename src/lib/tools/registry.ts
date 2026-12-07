import { matchesAccept } from '#lib/utils/accept.js';
import type { Category, ToolDefinition } from './types';

export const categories: Category[] = [
	{
		id: 'image',
		name: 'Gambar',
		blurb: 'Konversi, resize, kompres, dan baca teks dari gambar',
		layout: 'feature'
	},
	{
		id: 'pdf',
		name: 'PDF & Dokumen',
		blurb: 'Gabung, pisah, kompres, kunci, dan ubah PDF atau dokumen Office',
		layout: 'grid'
	},
	{
		id: 'data',
		name: 'Data & Teks',
		blurb: 'CSV, JSON, YAML, Excel, Markdown, dan alat teks',
		layout: 'rows'
	},
	{
		id: 'media',
		name: 'Audio & Video',
		blurb: 'Konversi, kompres, potong, dan subtitle',
		layout: 'blocks'
	},
	{
		id: 'utility',
		name: 'Utilitas',
		blurb: 'QR, Base64, hash, UUID, warna, dan satuan',
		layout: 'compact'
	}
];

export const tools: ToolDefinition[] = [
	// ---- Gambar
	{
		slug: 'image-converter',
		name: 'Konversi Gambar',
		description: 'Ubah gambar antara PNG, JPG, dan WebP, dengan opsi kualitas dan ukuran.',
		category: 'image',
		keywords: ['png', 'jpg', 'jpeg', 'webp', 'resize', 'kompres', 'perkecil'],
		glyph: ['.png', '.webp'],
		accepts: ['image/*'],
		load: () => import('./image/ImageConverter.svelte')
	},
	{
		slug: 'ocr',
		name: 'Gambar ke Teks (OCR)',
		description: 'Ambil teks dari foto atau hasil scan, mendukung bahasa Indonesia dan Inggris.',
		category: 'image',
		keywords: ['ocr', 'scan', 'teks', 'tesseract', 'baca'],
		glyph: ['.jpg', 'teks'],
		accepts: ['image/*'],
		load: () => import('./image/OcrTool.svelte')
	},
	{
		slug: 'image-converter-all',
		name: 'Konversi Gambar Lengkap',
		description:
			'Banyak gambar sekaligus, termasuk HEIC, AVIF, TIFF, dan ICO, dengan opsi hapus metadata.',
		category: 'image',
		keywords: [
			'heic',
			'heif',
			'avif',
			'tiff',
			'ico',
			'psd',
			'batch',
			'exif',
			'metadata',
			'imagemagick',
			'gambar'
		],
		glyph: ['.heic', '.jpg'],
		accepts: ['.heic', '.heif', '.avif', '.tif', '.tiff', '.ico', '.psd', '.jxl'],
		desktopOnly: true,
		desktopReason:
			'Format seperti HEIC dan TIFF serta proses banyak file butuh ImageMagick yang terpasang di komputermu.',
		load: () => import('./desktop/ImageConverterAll.svelte')
	},

	// ---- PDF
	{
		slug: 'pdf-merge',
		name: 'Gabung PDF',
		description: 'Gabungkan beberapa file PDF menjadi satu, urutan bisa diatur.',
		category: 'pdf',
		keywords: ['merge', 'gabung', 'combine', 'pdf'],
		glyph: ['a + b', '.pdf'],
		accepts: ['.pdf'],
		load: () => import('./pdf/PdfMerge.svelte')
	},
	{
		slug: 'pdf-split',
		name: 'Pisah PDF',
		description: 'Ambil halaman tertentu, pisah per halaman, atau bagi per N halaman.',
		category: 'pdf',
		keywords: ['split', 'pisah', 'ekstrak', 'halaman', 'pdf'],
		glyph: ['.pdf', 'hal. 1-3'],
		accepts: ['.pdf'],
		load: () => import('./pdf/PdfSplit.svelte')
	},
	{
		slug: 'pdf-organize',
		name: 'Atur Halaman PDF',
		description: 'Putar, hapus, gandakan, atau susun ulang halaman PDF.',
		category: 'pdf',
		keywords: ['rotate', 'putar', 'hapus', 'urut', 'reorder', 'pdf'],
		glyph: ['1 2 3', '3 1 2'],
		accepts: ['.pdf'],
		load: () => import('./pdf/PdfOrganize.svelte')
	},
	{
		slug: 'pdf-to-image',
		name: 'PDF ke Gambar',
		description: 'Ubah setiap halaman PDF menjadi PNG atau JPG.',
		category: 'pdf',
		keywords: ['pdf', 'jpg', 'png', 'gambar', 'render'],
		glyph: ['.pdf', '.png'],
		accepts: ['.pdf'],
		load: () => import('./pdf/PdfToImage.svelte')
	},
	{
		slug: 'image-to-pdf',
		name: 'Gambar ke PDF',
		description: 'Gabungkan satu atau banyak gambar menjadi satu file PDF.',
		category: 'pdf',
		keywords: ['jpg', 'png', 'foto', 'pdf', 'gambar'],
		glyph: ['.jpg', '.pdf'],
		accepts: ['image/*'],
		load: () => import('./pdf/ImageToPdf.svelte')
	},
	{
		slug: 'pdf-to-text',
		name: 'PDF ke Teks',
		description: 'Ekstrak teks dari PDF yang berisi teks asli (bukan hasil scan).',
		category: 'pdf',
		keywords: ['pdf', 'teks', 'ekstrak', 'copy', 'txt'],
		glyph: ['.pdf', '.txt'],
		accepts: ['.pdf'],
		load: () => import('./pdf/PdfToText.svelte')
	},
	// ---- Khusus aplikasi desktop
	{
		slug: 'office-to-pdf',
		name: 'Word, Excel, PPT ke PDF',
		description:
			'Ubah dokumen Office dan LibreOffice menjadi PDF memakai LibreOffice di komputermu.',
		category: 'pdf',
		keywords: [
			'word',
			'docx',
			'excel',
			'xlsx',
			'powerpoint',
			'pptx',
			'office',
			'libreoffice',
			'pdf'
		],
		glyph: ['.docx', '.pdf'],
		accepts: ['.doc', '.docx', '.odt', '.rtf', '.xls', '.xlsx', '.ods', '.ppt', '.pptx', '.odp'],
		desktopOnly: true,
		desktopReason:
			'Mengubah dokumen Office butuh LibreOffice yang terpasang di komputermu. Browser tidak bisa menjalankannya.',
		load: () => import('./desktop/OfficeToPdf.svelte')
	},
	{
		slug: 'pdf-compress',
		name: 'Kompres PDF',
		description:
			'Perkecil ukuran PDF dengan Ghostscript, pilih antara terkecil dan kualitas cetak.',
		category: 'pdf',
		keywords: ['kompres', 'perkecil', 'ukuran', 'ghostscript', 'pdf'],
		glyph: ['12 MB', '2 MB'],
		accepts: ['application/pdf', '.pdf'],
		desktopOnly: true,
		desktopReason:
			'Kompres PDF memakai Ghostscript yang terpasang di komputermu. Browser tidak bisa menjalankannya.',
		load: () => import('./desktop/PdfCompress.svelte')
	},
	{
		slug: 'document-converter',
		name: 'Konversi Dokumen',
		description:
			'Ubah Word, Excel, dan PowerPoint ke format lain: DOCX, ODT, XLSX, ODS, CSV, PPTX, dan PDF.',
		category: 'pdf',
		keywords: [
			'docx',
			'odt',
			'xlsx',
			'ods',
			'pptx',
			'odp',
			'rtf',
			'dokumen',
			'office',
			'libreoffice',
			'konversi'
		],
		glyph: ['.docx', '.odt'],
		accepts: ['.doc', '.docx', '.odt', '.rtf', '.xls', '.xlsx', '.ods', '.ppt', '.pptx', '.odp'],
		desktopOnly: true,
		desktopReason:
			'Mengubah antar format dokumen butuh LibreOffice yang terpasang di komputermu. Browser tidak bisa menjalankannya.',
		load: () => import('./desktop/DocumentConverter.svelte')
	},
	{
		slug: 'pdf-to-word',
		name: 'PDF ke Word',
		description: 'Ubah PDF berisi teks menjadi dokumen Word yang bisa disunting.',
		category: 'pdf',
		keywords: ['pdf', 'word', 'docx', 'sunting', 'edit', 'libreoffice'],
		glyph: ['.pdf', '.docx'],
		accepts: ['application/pdf', '.pdf'],
		desktopOnly: true,
		desktopReason:
			'PDF ke Word memakai LibreOffice yang terpasang di komputermu. Browser tidak bisa menjalankannya.',
		load: () => import('./desktop/PdfToWord.svelte')
	},
	{
		slug: 'pdf-protect',
		name: 'Kunci dan Buka Kunci PDF',
		description:
			'Beri kata sandi AES-256 pada PDF, atau buka PDF yang sudah kamu ketahui kata sandinya.',
		category: 'pdf',
		keywords: [
			'pdf',
			'kunci',
			'kata sandi',
			'password',
			'enkripsi',
			'lindungi',
			'buka kunci',
			'qpdf'
		],
		glyph: ['.pdf', 'sandi'],
		accepts: ['application/pdf', '.pdf'],
		desktopOnly: true,
		desktopReason:
			'Enkripsi PDF memakai qpdf yang terpasang di komputermu. Browser tidak punya alat yang memadai untuk itu.',
		load: () => import('./desktop/PdfProtect.svelte')
	},
	{
		slug: 'pdf-to-image-hd',
		name: 'PDF ke Gambar Resolusi Tinggi',
		description:
			'Ubah setiap halaman PDF menjadi PNG atau JPG hingga 600 dpi, dengan pilihan rentang halaman.',
		category: 'pdf',
		keywords: ['pdf', 'gambar', 'png', 'jpg', 'dpi', 'resolusi', 'poppler', 'halaman'],
		glyph: ['.pdf', '300 dpi'],
		accepts: ['application/pdf', '.pdf'],
		desktopOnly: true,
		desktopReason:
			'Versi resolusi tinggi memakai Poppler yang terpasang di komputermu. Versi web "PDF ke Gambar" tetap tersedia untuk kebutuhan biasa.',
		load: () => import('./desktop/PdfToImagesHd.svelte')
	},

	// ---- Data & Teks
	{
		slug: 'data-converter',
		name: 'Konversi Data',
		description: 'Ubah antara CSV, TSV, JSON, YAML, dan Excel (XLSX).',
		category: 'data',
		keywords: ['csv', 'json', 'yaml', 'xlsx', 'excel', 'tsv', 'spreadsheet'],
		glyph: ['.csv', '.xlsx'],
		accepts: ['.csv', '.tsv', '.json', '.yaml', '.yml', '.xlsx', '.xls'],
		load: () => import('./data/DataConverter.svelte')
	},
	{
		slug: 'json-formatter',
		name: 'Rapikan & Validasi JSON',
		description: 'Format, minify, urutkan kunci, dan cek validitas JSON dengan posisi error.',
		category: 'data',
		keywords: ['json', 'format', 'minify', 'validasi', 'beautify'],
		glyph: ['{a:1}', '{ a: 1 }'],
		load: () => import('./data/JsonFormatter.svelte')
	},
	{
		slug: 'markdown',
		name: 'Markdown ke HTML / PDF',
		description:
			'Tulis Markdown, lihat pratinjau, lalu unduh sebagai HTML atau simpan sebagai PDF.',
		category: 'data',
		keywords: ['markdown', 'md', 'html', 'pdf', 'preview'],
		glyph: ['.md', '.html'],
		accepts: ['.md', '.markdown'],
		load: () => import('./data/MarkdownConverter.svelte')
	},
	{
		slug: 'text-diff',
		name: 'Bandingkan Teks',
		description: 'Lihat perbedaan dua teks per baris, kata, atau karakter.',
		category: 'data',
		keywords: ['diff', 'banding', 'compare', 'perbedaan'],
		glyph: ['abc', 'abd'],
		load: () => import('./data/TextDiff.svelte')
	},
	{
		slug: 'text-tools',
		name: 'Alat Teks',
		description:
			'Hitung kata, ubah huruf (camelCase, snake_case, dll), urutkan dan bersihkan baris.',
		category: 'data',
		keywords: ['kata', 'karakter', 'huruf besar', 'case', 'sort', 'duplikat', 'word count'],
		glyph: ['aA', 'Aa'],
		load: () => import('./data/TextTools.svelte')
	},
	// ---- Audio & Video
	{
		slug: 'audio-converter',
		name: 'Konversi Audio',
		description:
			'Ubah ke MP3, M4A, OGG, WAV, atau FLAC. Bisa ekstrak suara dari video dan potong durasi.',
		category: 'media',
		keywords: ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'ekstrak audio', 'musik'],
		glyph: ['.wav', '.mp3'],
		accepts: ['audio/*', 'video/*'],
		load: () => import('./media/AudioConverter.svelte')
	},
	{
		slug: 'video-converter',
		name: 'Konversi & Kompres Video',
		description: 'Ubah ke MP4, WebM, atau MKV, perkecil resolusi, potong, dan hapus suara.',
		category: 'media',
		keywords: ['mp4', 'webm', 'mkv', 'mov', 'kompres', 'video', 'resize', 'potong'],
		glyph: ['.mov', '.mp4'],
		accepts: ['video/*'],
		load: () => import('./media/VideoConverter.svelte')
	},
	{
		slug: 'video-to-gif',
		name: 'Video ke GIF',
		description: 'Buat GIF animasi dari video dengan pengaturan FPS dan lebar.',
		category: 'media',
		keywords: ['gif', 'animasi', 'video'],
		glyph: ['.mp4', '.gif'],
		accepts: ['video/*'],
		load: () => import('./media/GifMaker.svelte')
	},
	{
		slug: 'subtitle-converter',
		name: 'Konversi Subtitle',
		description: 'Ubah SRT ke VTT atau sebaliknya, dan geser waktu subtitle.',
		category: 'media',
		keywords: ['srt', 'vtt', 'subtitle', 'teks film', 'sinkron'],
		glyph: ['.srt', '.vtt'],
		accepts: ['.srt', '.vtt'],
		load: () => import('./media/SubtitleConverter.svelte')
	},
	{
		slug: 'media-fast',
		name: 'Video & Audio Cepat',
		description:
			'Konversi dan kompres video atau audio dengan ffmpeg asli: MP4, WebM, MKV, GIF, MP3, M4A, OGG, Opus, FLAC, WAV.',
		category: 'media',
		keywords: [
			'video',
			'audio',
			'mp4',
			'webm',
			'mkv',
			'mp3',
			'gif',
			'kompres',
			'ffmpeg',
			'cepat',
			'film'
		],
		glyph: ['.mkv', '.mp4'],
		accepts: ['video/*', 'audio/*'],
		desktopOnly: true,
		desktopReason:
			'Versi cepat memakai ffmpeg yang terpasang di komputermu, tanpa batas memori browser. Versi web tetap tersedia untuk file kecil.',
		load: () => import('./desktop/MediaFast.svelte')
	},

	// ---- Utilitas
	{
		slug: 'qr-generator',
		name: 'Pembuat QR Code',
		description: 'Buat QR code dari teks atau URL, unduh sebagai PNG atau SVG.',
		category: 'utility',
		keywords: ['qr', 'qrcode', 'barcode', 'url'],
		glyph: ['url', 'qr'],
		load: () => import('./utility/QrGenerator.svelte')
	},
	{
		slug: 'qr-reader',
		name: 'Pembaca QR Code',
		description: 'Baca isi QR code dari gambar atau tangkapan layar.',
		category: 'utility',
		keywords: ['qr', 'scan', 'baca', 'qrcode'],
		glyph: ['qr', 'url'],
		accepts: ['image/*'],
		load: () => import('./utility/QrReader.svelte')
	},
	{
		slug: 'base64',
		name: 'Base64',
		description: 'Encode dan decode Base64, mendukung Unicode dan varian URL-safe.',
		category: 'utility',
		keywords: ['base64', 'encode', 'decode'],
		glyph: ['abc', 'YWJj'],
		load: () => import('./utility/Base64Tool.svelte')
	},
	{
		slug: 'url-encode',
		name: 'URL Encode / Decode',
		description: 'Encode dan decode teks untuk dipakai di URL.',
		category: 'utility',
		keywords: ['url', 'percent', 'encode', 'decode', 'query'],
		glyph: ['a b', 'a%20b'],
		load: () => import('./utility/UrlTool.svelte')
	},
	{
		slug: 'hash',
		name: 'Generator Hash',
		description: 'Hitung MD5, SHA-1, SHA-256, SHA-384, dan SHA-512 dari teks atau file.',
		category: 'utility',
		keywords: ['md5', 'sha', 'sha256', 'checksum', 'hash'],
		glyph: ['abc', 'ba78'],
		load: () => import('./utility/HashTool.svelte')
	},
	{
		slug: 'uuid',
		name: 'Generator UUID',
		description: 'Buat UUID v4 acak, satu atau banyak sekaligus.',
		category: 'utility',
		keywords: ['uuid', 'guid', 'id', 'acak'],
		glyph: ['id', '3f2a'],
		load: () => import('./utility/UuidTool.svelte')
	},
	{
		slug: 'color',
		name: 'Konversi Warna',
		description: 'Ubah warna antara HEX, RGB, dan HSL dengan pemilih warna.',
		category: 'utility',
		keywords: ['hex', 'rgb', 'hsl', 'warna', 'color', 'css'],
		glyph: ['#f00', 'rgb'],
		load: () => import('./utility/ColorTool.svelte')
	},
	{
		slug: 'units',
		name: 'Konversi Satuan',
		description: 'Panjang, massa, suhu, luas, volume, kecepatan, ukuran data, dan waktu.',
		category: 'utility',
		keywords: ['satuan', 'unit', 'suhu', 'berat', 'panjang', 'byte', 'celsius'],
		glyph: ['1 km', '1000 m'],
		load: () => import('./utility/UnitTool.svelte')
	}
];

function acceptsAll(t: ToolDefinition, files: { name: string; type: string }[]) {
	return !!t.accepts?.length && files.every((f) => t.accepts!.some((a) => matchesAccept(f, a)));
}

/**
 * Tool web yang bisa membuka SEMUA file yang diberikan (mis. beberapa PDF jadi gabung PDF).
 * Tool khusus desktop tidak ikut: ia memilih file lewat dialog sistem, bukan menerima File dari halaman.
 */
export function toolsForFiles(files: { name: string; type: string }[]): ToolDefinition[] {
	if (!files.length) return [];
	return tools.filter((t) => !t.desktopOnly && acceptsAll(t, files));
}

/** Tool khusus aplikasi desktop yang cocok dengan file ini, untuk ditawarkan terpisah. */
export function desktopToolsForFiles(files: { name: string; type: string }[]): ToolDefinition[] {
	if (!files.length) return [];
	return tools.filter((t) => t.desktopOnly && acceptsAll(t, files));
}

export const getTool = (slug: string) => tools.find((t) => t.slug === slug);
export const getCategory = (id: string) => categories.find((c) => c.id === id);
