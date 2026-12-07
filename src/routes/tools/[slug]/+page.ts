import { error } from '@sveltejs/kit';
import { getCategory, getTool, tools } from '#lib/tools/registry.js';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => tools.map((t) => ({ slug: t.slug }));

export const load: PageLoad = async ({ params }) => {
	const tool = getTool(params.slug);
	if (!tool) error(404, 'Tool tidak ditemukan');
	const mod = await tool.load();
	return {
		meta: {
			slug: tool.slug,
			name: tool.name,
			description: tool.description,
			categoryId: tool.category,
			category: getCategory(tool.category)?.name ?? '',
			glyph: tool.glyph,
			desktopOnly: !!tool.desktopOnly,
			desktopReason: tool.desktopReason ?? ''
		},
		Tool: mod.default
	};
};
