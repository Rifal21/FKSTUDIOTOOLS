/** Tandai elemen `data-in` saat pertama kali terlihat di layar (sekali saja). Gayanya ada di app.css. */
export function reveal(node: HTMLElement) {
	if (typeof IntersectionObserver === 'undefined') {
		node.dataset.in = '';
		return;
	}
	const io = new IntersectionObserver(
		(entries) => {
			if (entries.some((e) => e.isIntersecting)) {
				node.dataset.in = '';
				io.disconnect();
			}
		},
		{ threshold: 0.1, rootMargin: '0px 0px -6% 0px' }
	);
	io.observe(node);
	return { destroy: () => io.disconnect() };
}
