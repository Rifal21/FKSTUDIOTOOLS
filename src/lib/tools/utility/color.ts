export interface Rgba {
	r: number;
	g: number;
	b: number;
	a: number;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
	h = ((h % 360) + 360) % 360;
	s /= 100;
	l /= 100;
	const k = (n: number) => (n + h / 30) % 12;
	const a = s * Math.min(l, 1 - l);
	const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
	return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
	r /= 255;
	g /= 255;
	b /= 255;
	const max = Math.max(r, g, b),
		min = Math.min(r, g, b);
	const l = (max + min) / 2;
	const d = max - min;
	if (d === 0) return [0, 0, Math.round(l * 100)];
	const s = d / (1 - Math.abs(2 * l - 1));
	let h: number;
	if (max === r) h = ((g - b) / d) % 6;
	else if (max === g) h = (b - r) / d + 2;
	else h = (r - g) / d + 4;
	return [Math.round(((h * 60 + 360) % 360) * 10) / 10, Math.round(s * 100), Math.round(l * 100)];
}

export function parseColor(input: string): Rgba | null {
	const s = input.trim().toLowerCase();
	let m = s.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
	if (m) {
		let h = m[1];
		if (h.length <= 4) h = [...h].map((c) => c + c).join('');
		const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
		return {
			r: n(0),
			g: n(2),
			b: n(4),
			a: h.length === 8 ? Math.round((n(6) / 255) * 100) / 100 : 1
		};
	}
	m = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
	if (m) {
		const a = m[4] ? (m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])) : 1;
		return {
			r: clamp(Math.round(+m[1]), 0, 255),
			g: clamp(Math.round(+m[2]), 0, 255),
			b: clamp(Math.round(+m[3]), 0, 255),
			a: clamp(a, 0, 1)
		};
	}
	m = s.match(
		/^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/
	);
	if (m) {
		const [r, g, b] = hslToRgb(+m[1], clamp(+m[2], 0, 100), clamp(+m[3], 0, 100));
		const a = m[4] ? (m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])) : 1;
		return { r, g, b, a: clamp(a, 0, 1) };
	}
	return null;
}

const hex2 = (n: number) => n.toString(16).padStart(2, '0');

export function formatColor({ r, g, b, a }: Rgba) {
	const [h, s, l] = rgbToHsl(r, g, b);
	const alpha = a < 1;
	return {
		hex: `#${hex2(r)}${hex2(g)}${hex2(b)}${alpha ? hex2(Math.round(a * 255)) : ''}`,
		rgb: alpha ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`,
		hsl: alpha ? `hsla(${h}, ${s}%, ${l}%, ${a})` : `hsl(${h}, ${s}%, ${l}%)`
	};
}
