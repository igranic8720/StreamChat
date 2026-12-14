import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DEFAULT_FOCUS, MAX_SECONDS, MIN_SECONDS, SOUNDS, isSoundId, validateFocus } from './focus.ts';

describe('validateFocus', () => {
	it('the defaults are themselves valid', () => {
		expect(validateFocus(DEFAULT_FOCUS)).toEqual(DEFAULT_FOCUS);
	});

	it('accepts exactly the in-range values and returns them unchanged', () => {
		fc.assert(
			fc.property(fc.constantFrom(...SOUNDS.map((s) => s.id)), fc.double({ min: 0, max: 1, noNaN: true }), fc.integer({ min: MIN_SECONDS, max: MAX_SECONDS }), (sound, volume, seconds) => {
				expect(validateFocus({ sound, volume, seconds })).toEqual({ sound, volume, seconds });
			})
		);
	});

	it('rejects anything out of range, missing, or the wrong type (older saved settings had no seconds)', () => {
		fc.assert(
			fc.property(fc.anything(), (v) => {
				const out = validateFocus(v);
				if (out) {
					expect(isSoundId(out.sound)).toBe(true);
					expect(out.volume).toBeGreaterThanOrEqual(0);
					expect(out.volume).toBeLessThanOrEqual(1);
					expect(out.seconds).toBeGreaterThanOrEqual(MIN_SECONDS);
					expect(out.seconds).toBeLessThanOrEqual(MAX_SECONDS);
				}
			})
		);
		expect(validateFocus({ sound: 'pop', volume: 0.8 })).toBeNull();
		expect(validateFocus({ sound: 'pop', volume: 0.8, seconds: 500 })).toBeNull();
		expect(validateFocus({ sound: 'nope', volume: 0.8, seconds: 10 })).toBeNull();
		expect(validateFocus({ sound: 'pop', volume: 2, seconds: 10 })).toBeNull();
		expect(validateFocus(null)).toBeNull();
	});
});
