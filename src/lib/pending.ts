import { matchesAccept } from '#lib/utils/accept.js';

// File yang dijatuhkan di beranda dibawa ke tool tujuan lewat memori (tidak pernah keluar dari browser).
let pending: File[] = [];

export const setPending = (files: File[]) => {
	pending = files;
};
export const clearPending = () => {
	pending = [];
};
/** Ambil (dan kosongkan) file tertunda yang cocok dengan `accept` milik tool. */
export function takePending(accept: string): File[] {
	const mine = pending.filter((f) => matchesAccept(f, accept));
	pending = [];
	return mine;
}
