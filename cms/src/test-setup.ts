// jsdom lacks browser APIs that Radix components call. Stubs only; no behaviour is tested through them.
if (typeof window !== 'undefined') {
	globalThis.ResizeObserver ??= class {
		observe() {}
		unobserve() {}
		disconnect() {}
	};
	Element.prototype.scrollIntoView ??= function () {};
	Element.prototype.hasPointerCapture ??= () => false;
	Element.prototype.releasePointerCapture ??= function () {};
}

/* jsdom has no layout, so nothing is ever seen scrolling. */
globalThis.IntersectionObserver ??= class {
	observe() {}
	unobserve() {}
	disconnect() {}
} as unknown as typeof IntersectionObserver;
