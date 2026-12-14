/** Minimal image headers for tests. Only the bytes the sniffer reads are real. */
const le16 = (n: number) => [n & 0xff, (n >> 8) & 0xff];
const le24 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff];
const be16 = (n: number) => [(n >> 8) & 0xff, n & 0xff];
const be32 = (n: number) => [(n >>> 24) & 0xff, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
const ascii = (s: string) => [...s].map((ch) => ch.charCodeAt(0));
const riff = (chunk: number[]) => new Uint8Array([...ascii('RIFF'), ...be32(0).reverse(), ...ascii('WEBP'), ...chunk]);

export const fixtures: Record<string, (w: number, h: number) => Uint8Array<ArrayBuffer>> = {
	png: (w: number, h: number) =>
		new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...be32(13), ...ascii('IHDR'), ...be32(w), ...be32(h), 8, 6, 0, 0, 0]),
	gif: (w: number, h: number) => new Uint8Array([...ascii('GIF89a'), ...le16(w), ...le16(h), 0, 0, 0]),
	jpeg: (w: number, h: number) =>
		new Uint8Array([
			0xff, 0xd8,
			// An APP0 segment the sniffer must skip.
			0xff, 0xe0, ...be16(6), 1, 2, 3, 4,
			0xff, 0xc0, ...be16(11), 8, ...be16(h), ...be16(w), 3, 0, 0,
		]),
	webpLossy: (w: number, h: number) =>
		riff([...ascii('VP8 '), 0, 0, 0, 0, 0, 0, 0, 0x9d, 0x01, 0x2a, ...le16(w), ...le16(h)]),
	webpLossless: (w: number, h: number) => {
		const bits = (w - 1) | ((h - 1) << 14);
		return riff([...ascii('VP8L'), 0, 0, 0, 0, 0x2f, bits & 0xff, (bits >> 8) & 0xff, (bits >> 16) & 0xff, (bits >>> 24) & 0xff]);
	},
	webpExtended: (w: number, h: number) => riff([...ascii('VP8X'), 10, 0, 0, 0, 0, 0, 0, 0, ...le24(w - 1), ...le24(h - 1)]),
};
