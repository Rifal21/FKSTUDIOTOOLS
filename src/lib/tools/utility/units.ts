export interface Unit {
	id: string;
	name: string;
	/** Faktor ke satuan dasar grup (tidak dipakai untuk suhu). */
	factor: number;
}
export interface UnitGroup {
	id: string;
	name: string;
	units: Unit[];
}

export const unitGroups: UnitGroup[] = [
	{
		id: 'length',
		name: 'Panjang',
		units: [
			{ id: 'mm', name: 'Milimeter (mm)', factor: 0.001 },
			{ id: 'cm', name: 'Sentimeter (cm)', factor: 0.01 },
			{ id: 'm', name: 'Meter (m)', factor: 1 },
			{ id: 'km', name: 'Kilometer (km)', factor: 1000 },
			{ id: 'in', name: 'Inci (in)', factor: 0.0254 },
			{ id: 'ft', name: 'Kaki (ft)', factor: 0.3048 },
			{ id: 'yd', name: 'Yard (yd)', factor: 0.9144 },
			{ id: 'mi', name: 'Mil (mi)', factor: 1609.344 }
		]
	},
	{
		id: 'mass',
		name: 'Massa',
		units: [
			{ id: 'mg', name: 'Miligram (mg)', factor: 1e-6 },
			{ id: 'g', name: 'Gram (g)', factor: 0.001 },
			{ id: 'kg', name: 'Kilogram (kg)', factor: 1 },
			{ id: 't', name: 'Ton (t)', factor: 1000 },
			{ id: 'oz', name: 'Ons (oz)', factor: 0.028349523125 },
			{ id: 'lb', name: 'Pon (lb)', factor: 0.45359237 }
		]
	},
	{
		id: 'temperature',
		name: 'Suhu',
		units: [
			{ id: 'c', name: 'Celsius (°C)', factor: 1 },
			{ id: 'f', name: 'Fahrenheit (°F)', factor: 1 },
			{ id: 'k', name: 'Kelvin (K)', factor: 1 }
		]
	},
	{
		id: 'area',
		name: 'Luas',
		units: [
			{ id: 'cm2', name: 'cm²', factor: 1e-4 },
			{ id: 'm2', name: 'm²', factor: 1 },
			{ id: 'ha', name: 'Hektare (ha)', factor: 10_000 },
			{ id: 'km2', name: 'km²', factor: 1e6 },
			{ id: 'ft2', name: 'ft²', factor: 0.09290304 },
			{ id: 'ac', name: 'Acre', factor: 4046.8564224 }
		]
	},
	{
		id: 'volume',
		name: 'Volume',
		units: [
			{ id: 'ml', name: 'Mililiter (ml)', factor: 0.001 },
			{ id: 'l', name: 'Liter (l)', factor: 1 },
			{ id: 'm3', name: 'm³', factor: 1000 },
			{ id: 'tsp', name: 'Sendok teh AS (tsp)', factor: 0.00492892159375 },
			{ id: 'tbsp', name: 'Sendok makan AS (tbsp)', factor: 0.01478676478125 },
			{ id: 'cup', name: 'Cangkir AS', factor: 0.2365882365 },
			{ id: 'gal', name: 'Galon AS', factor: 3.785411784 }
		]
	},
	{
		id: 'speed',
		name: 'Kecepatan',
		units: [
			{ id: 'ms', name: 'm/s', factor: 1 },
			{ id: 'kmh', name: 'km/jam', factor: 1 / 3.6 },
			{ id: 'mph', name: 'mil/jam (mph)', factor: 0.44704 },
			{ id: 'kn', name: 'Knot', factor: 1852 / 3600 }
		]
	},
	{
		id: 'data',
		name: 'Ukuran data',
		units: [
			{ id: 'b', name: 'Byte (B)', factor: 1 },
			{ id: 'kb', name: 'KB (1000)', factor: 1e3 },
			{ id: 'mb', name: 'MB (1000²)', factor: 1e6 },
			{ id: 'gb', name: 'GB (1000³)', factor: 1e9 },
			{ id: 'tb', name: 'TB (1000⁴)', factor: 1e12 },
			{ id: 'kib', name: 'KiB (1024)', factor: 1024 },
			{ id: 'mib', name: 'MiB (1024²)', factor: 1024 ** 2 },
			{ id: 'gib', name: 'GiB (1024³)', factor: 1024 ** 3 }
		]
	},
	{
		id: 'time',
		name: 'Waktu',
		units: [
			{ id: 'ms', name: 'Milidetik', factor: 0.001 },
			{ id: 's', name: 'Detik', factor: 1 },
			{ id: 'min', name: 'Menit', factor: 60 },
			{ id: 'h', name: 'Jam', factor: 3600 },
			{ id: 'd', name: 'Hari', factor: 86_400 },
			{ id: 'w', name: 'Minggu', factor: 604_800 }
		]
	}
];

const toCelsius = (v: number, u: string) =>
	u === 'f' ? ((v - 32) * 5) / 9 : u === 'k' ? v - 273.15 : v;
const fromCelsius = (v: number, u: string) =>
	u === 'f' ? (v * 9) / 5 + 32 : u === 'k' ? v + 273.15 : v;

export function convertUnit(value: number, groupId: string, from: string, to: string): number {
	const group = unitGroups.find((g) => g.id === groupId);
	if (!group) throw new Error(`Grup satuan tidak dikenal: ${groupId}`);
	if (groupId === 'temperature') return fromCelsius(toCelsius(value, from), to);
	const f = group.units.find((u) => u.id === from);
	const t = group.units.find((u) => u.id === to);
	if (!f || !t) throw new Error('Satuan tidak dikenal.');
	return (value * f.factor) / t.factor;
}

/** Maksimal 10 angka signifikan, tanpa ekor nol dan tanpa noise floating point. */
export function formatNumber(n: number) {
	if (!Number.isFinite(n)) return '-';
	return String(Number(n.toPrecision(10)));
}
