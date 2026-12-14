export type ImageInfo = { mimeType: string; ext: 'jpg' | 'png' | 'webp' | 'gif'; width: number; height: number };

const startsWith = (b: Uint8Array, bytes: number[], at = 0) => bytes.every((v, i) => b[at + i] === v);
const ascii = (s: string) => [...s].map((ch) => ch.charCodeAt(0));
const be16 = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const be32 = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const le16 = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8);
const le24 = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);

const valid = (info: ImageInfo) => (info.width > 0 && info.height > 0 ? info : null);

function jpeg(b: Uint8Array): ImageInfo | null {
	let i = 2;
	while (i + 9 < b.length) {
		if (b[i] !== 0xff) return null;
		const marker = b[i + 1];
		if (marker === 0xff) {
			i++;
			continue;
		}
		const length = be16(b, i + 2);
		// SOF markers carry the size; C4, C8 and CC are other tables.
		if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
			return valid({ mimeType: 'image/jpeg', ext: 'jpg', height: be16(b, i + 5), width: be16(b, i + 7) });
		}
		if (length < 2) return null;
		i += 2 + length;
	}
	return null;
}

function webp(b: Uint8Array): ImageInfo | null {
	const base = { mimeType: 'image/webp', ext: 'webp' } as const;
	if (startsWith(b, ascii('VP8 '), 12) && b.length >= 30 && startsWith(b, [0x9d, 0x01, 0x2a], 23)) {
		return valid({ ...base, width: le16(b, 26) & 0x3fff, height: le16(b, 28) & 0x3fff });
	}
	if (startsWith(b, ascii('VP8L'), 12) && b.length >= 25 && b[20] === 0x2f) {
		const bits = (b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24)) >>> 0;
		return valid({ ...base, width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 });
	}
	if (startsWith(b, ascii('VP8X'), 12) && b.length >= 30) {
		return valid({ ...base, width: le24(b, 24) + 1, height: le24(b, 27) + 1 });
	}
	return null;
}

/** Finds the image type from the file's first bytes. Returns null for anything else, including SVG. */
export function sniffImage(b: Uint8Array): ImageInfo | null {
	if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) && b.length >= 24 && startsWith(b, ascii('IHDR'), 12)) {
		return valid({ mimeType: 'image/png', ext: 'png', width: be32(b, 16), height: be32(b, 20) });
	}
	if ((startsWith(b, ascii('GIF87a')) || startsWith(b, ascii('GIF89a'))) && b.length >= 10) {
		return valid({ mimeType: 'image/gif', ext: 'gif', width: le16(b, 6), height: le16(b, 8) });
	}
	if (startsWith(b, [0xff, 0xd8, 0xff])) return jpeg(b);
	if (startsWith(b, ascii('RIFF')) && startsWith(b, ascii('WEBP'), 8)) return webp(b);
	return null;
}
