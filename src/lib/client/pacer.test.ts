import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PACE, MAX_PACE, MIN_OVERLAY_PACE, MIN_PACE, validatePace } from '../shared/pace.ts';
import { Pacer, Spreader } from './pacer.ts';

const rate = fc.integer({ min: 1, max: 30 });
/** A sequence of steps: push n items, then let some time pass. */
const steps = fc.array(fc.tuple(fc.integer({ min: 0, max: 40 }), fc.integer({ min: 10, max: 400 })), { maxLength: 60 });

function run(r: number, plan: [number, number][], skip = true) {
	const p = new Pacer<number>(r, skip);
	let next = 0;
	let dropped = 0;
	let elapsed = 0;
	const released: number[] = [];
	for (const [n, ms] of plan) {
		dropped += p.push(Array.from({ length: n }, () => next++));
		released.push(...p.tick(ms));
		elapsed += ms;
	}
	return { p, pushed: next, dropped, released, elapsed };
}

describe('Pacer', () => {
	it('never shows more than the rate allows (plus one for rounding)', () => {
		fc.assert(
			fc.property(rate, steps, (r, plan) => {
				const { released, elapsed } = run(r, plan);
				expect(released.length).toBeLessThanOrEqual((r * elapsed) / 1000 + 1);
			})
		);
	});

	it('keeps messages in order and accounts for every one (shown, skipped or still waiting)', () => {
		fc.assert(
			fc.property(rate, steps, (r, plan) => {
				const { p, pushed, dropped, released } = run(r, plan);
				expect([...released].sort((a, b) => a - b)).toEqual(released);
				expect(new Set(released).size).toBe(released.length);
				expect(released.length + dropped + p.pending).toBe(pushed);
			})
		);
	});

	it('never lets the backlog grow past the cap, so the view stays current', () => {
		fc.assert(
			fc.property(rate, steps, (r, plan) => {
				const { p } = run(r, plan);
				expect(p.pending).toBeLessThanOrEqual(p.cap);
			})
		);
	});

	it('when chat is slower than the limit, nothing is skipped or delayed', () => {
		const p = new Pacer<number>(10);
		const shown: number[] = [];
		let skipped = 0;
		for (let i = 0; i < 50; i++) {
			skipped += p.push([i]);
			shown.push(...p.tick(100)); // 10 per second in, 10 per second allowed
		}
		expect(skipped).toBe(0);
		expect(shown).toHaveLength(50);
	});

	it('with skipping off, nothing is dropped: a burst is delayed, then fully released in order', () => {
		fc.assert(
			fc.property(rate, fc.integer({ min: 1, max: 900 }), (r, n) => {
				const p = new Pacer<number>(r, false);
				expect(p.push(Array.from({ length: n }, (_, i) => i))).toBe(0);
				const shown: number[] = [];
				for (let t = 0; t < Math.ceil((n / r) * 10) + 20; t++) shown.push(...p.tick(100));
				expect(shown).toEqual(Array.from({ length: n }, (_, i) => i));
			})
		);
	});

	it('with skipping off, the backlog still has a hard limit so memory cannot grow forever', () => {
		const p = new Pacer<number>(5, false);
		expect(p.push(Array.from({ length: 1500 }, (_, i) => i))).toBe(500);
		expect(p.pending).toBe(1000);
	});

	it('a burst is released a few at a time, newest kept', () => {
		const p = new Pacer<number>(4);
		const skipped = p.push(Array.from({ length: 100 }, (_, i) => i));
		expect(skipped).toBe(100 - p.cap);
		expect(p.tick(500)).toEqual([94, 95]); // 4/s for half a second = 2 messages
		expect(p.tick(500)).toEqual([96, 97]);
	});

	it('remove() drops waiting items that match', () => {
		const p = new Pacer<number>(5);
		p.push([1, 2, 3, 4]);
		p.remove((x) => x % 2 === 0);
		expect(p.tick(1000)).toEqual([1, 3]);
	});
});

describe('validatePace', () => {
	it('always returns something usable, whatever was saved', () => {
		fc.assert(
			fc.property(fc.anything(), (v) => {
				const p = validatePace(v);
				expect(typeof p.on).toBe('boolean');
				expect(Number.isInteger(p.perSecond)).toBe(true);
				expect(p.perSecond).toBeGreaterThanOrEqual(MIN_PACE);
				expect(p.perSecond).toBeLessThanOrEqual(MAX_PACE);
				expect(p.overlayPerSecond).toBeGreaterThanOrEqual(MIN_OVERLAY_PACE);
				expect(p.overlayPerSecond).toBeLessThanOrEqual(MAX_PACE);
				expect(p.overlayPerSecond * 2).toBe(Math.round(p.overlayPerSecond * 2));
			})
		);
	});

	it('keeps valid saved values and defaults the rest', () => {
		expect(validatePace({ on: false, perSecond: 12, skip: true, overlay: true, overlayPerSecond: 1.5 })).toEqual({ on: false, perSecond: 12, skip: true, overlay: true, overlayPerSecond: 1.5 });
		expect(validatePace({ overlayPerSecond: 0.7 }).overlayPerSecond).toBe(0.5);
		expect(validatePace({ overlayPerSecond: 0 }).overlayPerSecond).toBe(DEFAULT_PACE.overlayPerSecond);
		expect(validatePace(null)).toEqual(DEFAULT_PACE);
		expect(validatePace({ on: true, perSecond: 999 })).toEqual(DEFAULT_PACE);
		expect(DEFAULT_PACE.skip).toBe(false); // never skips unless asked
		expect(DEFAULT_PACE.overlay).toBe(false); // the stream overlay is slowed only if asked
	});
});

describe('Spreader (bursts on the /chat overlay)', () => {
	it('loses nothing, keeps order, and clears any burst within a few seconds', () => {
		fc.assert(
			fc.property(fc.integer({ min: 0, max: 500 }), (n) => {
				const s = new Spreader<number>();
				const all = Array.from({ length: n }, (_, i) => i);
				s.push(all);
				const out: number[] = [];
				let ticks = 0;
				while (s.pending && ticks++ < 100) out.push(...s.tick(100));
				expect(out).toEqual(all);
				expect(ticks).toBeLessThanOrEqual(50); // 5 seconds, even for 500 at once
			})
		);
	});

	it('never releases a whole large burst at once', () => {
		const s = new Spreader<number>();
		s.push(Array.from({ length: 40 }, (_, i) => i));
		expect(s.tick(100)).toHaveLength(4);
	});
});
