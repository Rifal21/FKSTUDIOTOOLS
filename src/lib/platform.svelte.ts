import { isDesktop } from './platform.js';

/** Status platform yang reaktif. Awalnya "web" supaya halaman prerender sama di semua platform. */
export const platform = $state({ desktop: false });

export function detectPlatform() {
	platform.desktop = isDesktop();
	document.documentElement.dataset.platform = platform.desktop ? 'desktop' : 'web';
}
