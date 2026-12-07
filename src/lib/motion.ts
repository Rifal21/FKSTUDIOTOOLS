import { cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';

export const prefersReducedMotion = () =>
	typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Muncul: naik sedikit sambil membesar. Pengguna yang menolak gerak langsung melihat hasil akhirnya. */
export function pop(
	_node: Element,
	{ delay = 0, y = 10 }: { delay?: number; y?: number } = {}
): TransitionConfig {
	const off = prefersReducedMotion();
	return {
		delay: off ? 0 : delay,
		duration: off ? 0 : 280,
		easing: cubicOut,
		css: (t, u) => `opacity:${t};transform:translateY(${u * y}px) scale(${0.97 + 0.03 * t})`
	};
}

/** Hilang: mengecil dan memendek agar daftar di bawahnya turun mulus. */
export function leave(node: Element): TransitionConfig {
	const off = prefersReducedMotion();
	const h = (node as HTMLElement).offsetHeight;
	return {
		duration: off ? 0 : 200,
		easing: cubicOut,
		css: (t) => `opacity:${t};height:${h * t}px;margin-bottom:${t * 0.5}rem;overflow:hidden`
	};
}
