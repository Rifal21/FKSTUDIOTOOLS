import { tick } from 'svelte';
import { isDesktop } from './platform.js';

/** Status platform yang reaktif. Awalnya "web" supaya halaman prerender sama di semua platform. */
export const platform = $state({ desktop: false });

export async function detectPlatform() {
	platform.desktop = isDesktop();
	const root = document.documentElement;
	root.dataset.platform = platform.desktop ? 'desktop' : 'web';
	// Tampilkan halaman setelah tata letak sesuai platform sudah dirender (lihat app.html).
	await tick();
	root.dataset.ready = '';
}
