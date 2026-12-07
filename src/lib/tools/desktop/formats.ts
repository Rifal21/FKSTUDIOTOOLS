/** Format dokumen Office dan tujuan konversinya. Harus sejalan dengan `targets_for` di src-tauri/src/tools/office.rs. */

export const OFFICE_EXT = [
	'doc',
	'docx',
	'odt',
	'rtf',
	'txt',
	'xls',
	'xlsx',
	'ods',
	'csv',
	'ppt',
	'pptx',
	'odp'
];

const WRITER = ['doc', 'docx', 'odt', 'rtf', 'txt'];
const CALC = ['xls', 'xlsx', 'ods', 'csv'];
const IMPRESS = ['ppt', 'pptx', 'odp'];

export function targetsFor(ext: string): string[] {
	if (WRITER.includes(ext)) return ['docx', 'odt', 'rtf', 'txt', 'pdf'];
	if (CALC.includes(ext)) return ['xlsx', 'ods', 'csv', 'pdf'];
	if (IMPRESS.includes(ext)) return ['pptx', 'odp', 'pdf'];
	return [];
}

export const TARGET_LABEL: Record<string, string> = {
	docx: 'Word (.docx)',
	odt: 'LibreOffice Writer (.odt)',
	rtf: 'Rich Text (.rtf)',
	txt: 'Teks polos (.txt)',
	pdf: 'PDF (.pdf)',
	xlsx: 'Excel (.xlsx)',
	ods: 'LibreOffice Calc (.ods)',
	csv: 'CSV (.csv), hanya lembar pertama',
	pptx: 'PowerPoint (.pptx)',
	odp: 'LibreOffice Impress (.odp)'
};

/** Pilihan tujuan yang sah untuk file ini: tujuan yang dipilih bila cocok, kalau tidak yang pertama. */
export function resolveTarget(ext: string, wanted: string): string {
	const options = targetsFor(ext);
	return options.includes(wanted) ? wanted : (options[0] ?? '');
}

export const IMAGE_IN = [
	'jpg',
	'jpeg',
	'png',
	'webp',
	'gif',
	'bmp',
	'tif',
	'tiff',
	'heic',
	'heif',
	'avif',
	'ico',
	'svg',
	'psd',
	'jxl'
];

export const IMAGE_OUT: [string, string][] = [
	['jpg', 'JPG, paling umum'],
	['png', 'PNG, tanpa kehilangan'],
	['webp', 'WebP, kecil untuk web'],
	['avif', 'AVIF, sangat kecil'],
	['heic', 'HEIC, format foto iPhone'],
	['tiff', 'TIFF, untuk arsip dan cetak'],
	['bmp', 'BMP'],
	['gif', 'GIF'],
	['ico', 'ICO, ikon Windows'],
	['pdf', 'PDF, satu gambar per file']
];

export const LOSSY = ['jpg', 'webp', 'avif', 'heic'];

export const MEDIA_IN = [
	'mp4',
	'mkv',
	'webm',
	'mov',
	'avi',
	'flv',
	'wmv',
	'm4v',
	'mpg',
	'mpeg',
	'3gp',
	'ts',
	'gif',
	'mp3',
	'm4a',
	'aac',
	'ogg',
	'opus',
	'flac',
	'wav',
	'wma',
	'aiff'
];

export const VIDEO_OUT: [string, string][] = [
	['mp4', 'MP4 (H.264), diputar di mana saja'],
	['webm', 'WebM (VP9), untuk web, lebih lambat dibuat'],
	['mkv', 'MKV (H.264)'],
	['gif', 'GIF beranimasi, tanpa suara']
];

export const AUDIO_OUT: [string, string][] = [
	['mp3', 'MP3'],
	['m4a', 'M4A (AAC)'],
	['ogg', 'OGG (Vorbis)'],
	['opus', 'Opus'],
	['flac', 'FLAC, tanpa kehilangan'],
	['wav', 'WAV, tanpa kompresi']
];

export const isVideoFormat = (f: string) => VIDEO_OUT.some(([k]) => k === f);
