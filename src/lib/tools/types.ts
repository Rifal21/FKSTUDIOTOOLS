import type { Component } from 'svelte';

export type CategoryId = 'image' | 'pdf' | 'document' | 'data' | 'media' | 'utility';

/** Susunan tile di beranda; dipilih mengikuti jumlah dan sifat isi tiap kategori. */
export type TileLayout = 'feature' | 'grid' | 'rows' | 'blocks' | 'compact';

export interface Category {
	id: CategoryId;
	name: string;
	blurb: string;
	layout: TileLayout;
}

/** Satu tool = metadata + komponen UI. Engine (WASM / native) tinggal di dalam komponennya. */
export interface ToolDefinition {
	slug: string;
	name: string;
	description: string;
	category: CategoryId;
	keywords: string[];
	/** Pasangan teks pada chip identitas: kondisi awal dan setelah diubah, mis. ['.png', '.webp']. */
	glyph: [string, string];
	/** Tipe file yang dipahami tool ini (gaya atribut accept). Kosong = tidak menerima file. */
	accepts?: string[];
	/** Hanya berjalan di aplikasi desktop (memakai program sistem). Di web tampil sebagai informasi, bukan alat. */
	desktopOnly?: boolean;
	/** Alasan tool ini tidak bisa di web, ditampilkan di halaman web. Wajib bila desktopOnly. */
	desktopReason?: string;
	/** id program sistem yang dipakai tool desktop (libreoffice, ghostscript, qpdf, ffmpeg, imagemagick, poppler). */
	engines?: string[];
	load: () => Promise<{ default: Component }>;
}
