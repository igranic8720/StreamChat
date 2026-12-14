/** Lightens usernames whose chat colour is too dark to read (e.g. deep blue on a dark scene). */
export function readableColor(hex: string, fallback = '#ffffff'): string {
	const m = /^#([0-9a-f]{6})$/i.exec(hex);
	if (!m) return fallback;
	const n = parseInt(m[1], 16);
	let [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
	const lum = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
	const MIN = 0.45;
	for (let i = 0; i < 10 && lum(r, g, b) < MIN; i++) {
		r += (255 - r) * 0.2;
		g += (255 - g) * 0.2;
		b += (255 - b) * 0.2;
	}
	return `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`;
}
