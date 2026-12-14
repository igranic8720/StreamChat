import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { readableColor } from './color.ts';

const channels = (rgb: string) => rgb.match(/\d+/g)!.map(Number);
const lum = ([r, g, b]: number[]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const hex = fc.tuple(fc.nat(255), fc.nat(255), fc.nat(255)).map(([r, g, b]) => ({ rgb: [r, g, b], css: '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('') }));

describe('readableColor', () => {
	it('every username colour ends up readable on a dark background (e.g. deep blue)', () => {
		fc.assert(
			fc.property(hex, ({ css }) => {
				expect(lum(channels(readableColor(css)))).toBeGreaterThanOrEqual(0.44);
			})
		);
	});

	it('leaves already-bright colours untouched', () => {
		fc.assert(
			fc.property(hex.filter(({ rgb }) => lum(rgb) >= 0.45), ({ rgb, css }) => {
				expect(channels(readableColor(css))).toEqual(rgb);
			})
		);
	});

	it('only ever lightens', () => {
		fc.assert(
			fc.property(hex, ({ rgb, css }) => {
				channels(readableColor(css)).forEach((c, i) => expect(c).toBeGreaterThanOrEqual(rgb[i] - 1));
			})
		);
	});

	it('uses the fallback for anything that is not #rrggbb', () => {
		fc.assert(fc.property(fc.string().filter((s) => !/^#[0-9a-f]{6}$/i.test(s)), (s) => {
			expect(readableColor(s, 'X')).toBe('X');
		}));
		expect(readableColor('')).toBe('#ffffff');
	});
});
