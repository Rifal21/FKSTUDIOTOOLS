<script lang="ts">
	import { ICONS, type IconName, type IconShape } from '#lib/icons.js';

	interface Props {
		name: IconName;
		size?: number;
	}
	let { name, size = 22 }: Props = $props();
	const shape: IconShape = $derived(ICONS[name]);
</script>

<!-- Dekoratif: nama menu selalu ada sebagai teks di sebelahnya. -->
<svg
	viewBox="0 0 24 24"
	width={size}
	height={size}
	fill="none"
	stroke="currentColor"
	stroke-width="1.9"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	focusable="false"
>
	{#each shape.soft ?? [] as d, i (i)}<path {d} fill="currentColor" fill-opacity="0.16" />{/each}
	{#each shape.ring ?? [] as [cx, cy, r], i (i)}<circle {cx} {cy} {r} />{/each}
	{#each shape.d ?? [] as d, i (i)}<path {d} />{/each}
	{#each shape.dots ?? [] as [cx, cy], i (i)}<circle
			{cx}
			{cy}
			r="1.3"
			fill="currentColor"
			stroke="none"
		/>{/each}
</svg>
