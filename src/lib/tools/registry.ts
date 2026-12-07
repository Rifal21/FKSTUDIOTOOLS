import { matchesAccept } from '#lib/utils/accept.js';
import type { Category, ToolDefinition } from './types';

export const categories: Category[] = [
	{
		id: 'image',
		name: 'Gambar',
		blurb: 'Ubah ukuran, kompres, potong, putar, beri watermark, dan konversi gambar',
		layout: 'grid'
	},
	{
		id: 'pdf',
		name: 'PDF',
		blurb: 'Gabung, pisah, beri nomor, tanda tangan, kompres, kunci, dan perbaiki PDF',
		layout: 'rows'
	},
	{
		id: 'document',
		name: 'Dokumen Office',
		blurb: 'Ubah Word, Excel, dan PowerPoint ke PDF atau ke format lain',
		layout: 'feature'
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
		slug: 'image-resize',
		name: 'Ubah Ukuran Gambar',
		description:
			'Perkecil atau perbesar gambar berdasarkan lebar, tinggi, persen, atau kotak, banyak file sekaligus.',
		category: 'image',
		keywords: [
			'resize',
			'ukuran',
			'perkecil',
			'perbesar',
			'lebar',
			'tinggi',
			'piksel',
			'thumbnail'
		],
		glyph: ['4000 px', '800 px'],
		accepts: ['image/*'],
		load: () => import('./image/ImageResize.svelte')
	},
	{
		slug: 'image-compress',
		name: 'Kompres Gambar',
		description:
			'Kecilkan ukuran file gambar dengan mengatur kualitas, atau cukup tentukan target dalam KB.',
		category: 'image',
		keywords: ['kompres', 'perkecil', 'ukuran file', 'kb', 'mb', 'jpg', 'webp', 'hemat'],
		glyph: ['3,2 MB', '240 KB'],
		accepts: ['image/*'],
		load: () => import('./image/ImageCompress.svelte')
	},
	{
		slug: 'image-crop',
		name: 'Potong Gambar',
		description:
			'Potong bagian gambar dengan rasio bebas atau tetap, termasuk ukuran pas foto 2x3, 3x4, dan 4x6.',
		category: 'image',
		keywords: ['crop', 'potong', 'pas foto', '3x4', '4x6', 'rasio', 'persegi', 'foto'],
		glyph: ['4:3', '1:1'],
		accepts: ['image/*'],
		load: () => import('./image/ImageCrop.svelte')
	},
	{
		slug: 'image-rotate',
		name: 'Putar dan Balik Gambar',
		description:
			'Putar 90 atau 180 derajat dan balik mendatar atau tegak, untuk banyak gambar sekaligus.',
		category: 'image',
		keywords: ['rotate', 'putar', 'balik', 'flip', 'cermin', 'miring', 'orientasi'],
		glyph: ['0°', '90°'],
		accepts: ['image/*'],
		load: () => import('./image/ImageRotate.svelte')
	},
	{
		slug: 'image-watermark',
		name: 'Watermark Gambar',
		description:
			'Tempelkan teks di satu pojok atau berulang memenuhi gambar, dengan pratinjau langsung.',
		category: 'image',
		keywords: ['watermark', 'cap', 'tanda air', 'teks', 'hak cipta', 'logo', 'foto'],
		glyph: ['polos', 'bercap'],
		accepts: ['image/*'],
		load: () => import('./image/ImageWatermark.svelte')
	},
	{
		slug: 'image-exif',
		name: 'Metadata Gambar (EXIF)',
		description:
			'Lihat apa yang tersimpan di foto, termasuk lokasi GPS dan jenis kamera, lalu hapus sebelum dibagikan.',
		category: 'image',
		keywords: ['exif', 'metadata', 'gps', 'lokasi', 'privasi', 'kamera', 'hapus', 'bersihkan'],
		glyph: ['GPS', 'bersih'],
		accepts: ['image/*'],
		load: () => import('./image/ImageExif.svelte')
	},
	{
		slug: 'image-remove-bg',
		name: 'Hapus Latar Gambar',
		description:
			'Buang latar belakang foto menjadi PNG transparan, atau ganti dengan warna polos seperti merah dan biru untuk pas foto.',
		category: 'image',
		keywords: [
			'remove background',
			'hapus latar',
			'latar belakang',
			'background',
			'transparan',
			'pas foto',
			'cutout',
			'potong objek',
			'bg'
		],
		glyph: ['latar', 'bening'],
		accepts: ['image/*'],
		load: () => import('./image/BackgroundRemover.svelte')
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
		engines: ['imagemagick'],
		desktopReason:
			'Format seperti HEIC dan TIFF serta proses banyak file butuh ImageMagick yang terpasang di komputermu.',
		load: () => import('./desktop/ImageConverterAll.svelte')
	},
	{
		slug: 'image-resize-batch',
		name: 'Ubah Ukuran Massal',
		description:
			'Ubah ukuran ratusan foto sekaligus, termasuk HEIC dan TIFF, tanpa batas memori browser.',
		category: 'image',
		keywords: ['resize', 'massal', 'batch', 'foto', 'heic', 'tiff', 'ukuran', 'imagemagick'],
		glyph: ['200 foto', '1280 px'],
		accepts: ['.heic', '.heif', '.avif', '.tif', '.tiff', '.psd', '.jxl'],
		desktopOnly: true,
		engines: ['imagemagick'],
		desktopReason:
			'Ubah ukuran massal memakai ImageMagick yang terpasang di komputermu. Versi web "Ubah Ukuran Gambar" tetap tersedia untuk file yang tidak terlalu banyak.',
		load: () => import('./desktop/ImageResizeBatch.svelte')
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
	{
		slug: 'pdf-page-numbers',
		name: 'Nomor Halaman PDF',
		description:
			'Tambahkan nomor halaman di atas atau bawah, mulai dari halaman dan angka yang kamu tentukan.',
		category: 'pdf',
		keywords: ['nomor', 'halaman', 'page number', 'penomoran', 'pdf', 'footer'],
		glyph: ['hal.', '1 2 3'],
		accepts: ['.pdf'],
		load: () => import('./pdf/PdfPageNumbers.svelte')
	},
	{
		slug: 'pdf-watermark',
		name: 'Watermark PDF',
		description:
			'Tempelkan teks seperti RAHASIA atau DRAFT di halaman PDF, satu per halaman atau berulang.',
		category: 'pdf',
		keywords: ['watermark', 'cap', 'rahasia', 'draft', 'tanda air', 'pdf'],
		glyph: ['.pdf', 'DRAFT'],
		accepts: ['.pdf'],
		load: () => import('./pdf/PdfWatermark.svelte')
	},
	{
		slug: 'pdf-sign',
		name: 'Tanda Tangan PDF',
		description:
			'Gambar, ketik, atau unggah tanda tangan, lalu tempatkan di halaman PDF yang kamu pilih.',
		category: 'pdf',
		keywords: ['tanda tangan', 'ttd', 'sign', 'signature', 'pdf', 'paraf'],
		glyph: ['.pdf', 'ttd'],
		accepts: ['.pdf'],
		load: () => import('./pdf/PdfSign.svelte')
	},
	// ---- Khusus aplikasi desktop
	{
		slug: 'office-to-pdf',
		name: 'Word, Excel, PPT ke PDF',
		description:
			'Ubah banyak dokumen Word, Excel, PowerPoint, dan LibreOffice menjadi PDF sekaligus.',
		category: 'document',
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
		engines: ['libreoffice'],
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
		engines: ['ghostscript'],
		desktopReason:
			'Kompres PDF memakai Ghostscript yang terpasang di komputermu. Browser tidak bisa menjalankannya.',
		load: () => import('./desktop/PdfCompress.svelte')
	},
	{
		slug: 'document-converter',
		name: 'Konversi Dokumen',
		description:
			'Ubah Word, Excel, dan PowerPoint ke format lain: DOCX, ODT, XLSX, ODS, CSV, PPTX, dan PDF.',
		category: 'document',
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
		engines: ['libreoffice'],
		desktopReason:
			'Mengubah antar format dokumen butuh LibreOffice yang terpasang di komputermu. Browser tidak bisa menjalankannya.',
		load: () => import('./desktop/DocumentConverter.svelte')
	},
	{
		slug: 'pdf-to-word',
		name: 'PDF ke Word',
		description: 'Ubah PDF berisi teks menjadi dokumen Word yang bisa disunting.',
		category: 'document',
		keywords: ['pdf', 'word', 'docx', 'sunting', 'edit', 'libreoffice'],
		glyph: ['.pdf', '.docx'],
		accepts: ['application/pdf', '.pdf'],
		desktopOnly: true,
		engines: ['libreoffice'],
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
		engines: ['qpdf'],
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
		engines: ['poppler'],
		desktopReason:
			'Versi resolusi tinggi memakai Poppler yang terpasang di komputermu. Versi web "PDF ke Gambar" tetap tersedia untuk kebutuhan biasa.',
		load: () => import('./desktop/PdfToImagesHd.svelte')
	},
	{
		slug: 'pdf-extract-images',
		name: 'Ekstrak Gambar dari PDF',
		description:
			'Ambil gambar yang tertanam di PDF dengan ukuran dan format aslinya, bukan tangkapan halaman.',
		category: 'pdf',
		keywords: ['ekstrak', 'gambar', 'foto', 'pdf', 'ambil', 'poppler', 'pdfimages'],
		glyph: ['.pdf', '.jpg'],
		accepts: ['application/pdf', '.pdf'],
		desktopOnly: true,
		engines: ['poppler'],
		desktopReason:
			'Mengambil gambar asli dari PDF memakai Poppler yang terpasang di komputermu. Browser tidak bisa membaca gambar tersemat tanpa mengubahnya.',
		load: () => import('./desktop/PdfExtractImages.svelte')
	},
	{
		slug: 'pdf-repair',
		name: 'Perbaiki dan Optimalkan PDF',
		description:
			'Bangun ulang PDF yang rusak atau tidak mau dibuka, dan siapkan agar cepat dibuka di web.',
		category: 'pdf',
		keywords: [
			'perbaiki',
			'repair',
			'rusak',
			'korup',
			'tidak bisa dibuka',
			'linearize',
			'qpdf',
			'pdf'
		],
		glyph: ['rusak', '.pdf'],
		accepts: ['application/pdf', '.pdf'],
		desktopOnly: true,
		engines: ['qpdf'],
		desktopReason:
			'Memperbaiki PDF memakai qpdf yang terpasang di komputermu. Browser tidak punya alat yang memadai untuk itu.',
		load: () => import('./desktop/PdfRepair.svelte')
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
		engines: ['ffmpeg'],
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

/** Tool desktop yang memakai program tertentu, untuk menjelaskan akibat bila program itu belum terpasang. */
export const toolsUsingEngine = (engineId: string) =>
	tools.filter((t) => t.engines?.includes(engineId));

export const getTool = (slug: string) => tools.find((t) => t.slug === slug);
export const getCategory = (id: string) => categories.find((c) => c.id === id);
