import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { springStep } from './smooth-feed.ts';

const distance = fc.double({ min: 0, max: 500, noNaN: true });
const dt = fc.double({ min: 0.001, max: 0.05, noNaN: true });

describe('springStep (how the /chat overlay glides)', () => {
	it('moves the same whatever the frame rate', () => {
		fc.assert(
			fc.property(distance, dt, (x0, t) => {
				const [x1] = springStep(x0, 0, t);
				const [xa, va] = springStep(x0, 0, t / 2);
				const [x2] = springStep(xa, va, t / 2);
				expect(x2).toBeCloseTo(x1, 6);
			})
		);
	});

	it('glides to rest without overshooting or bouncing', () => {
		fc.assert(
			fc.property(distance, fc.array(dt, { minLength: 1, maxLength: 80 }), (x0, steps) => {
				let x = x0;
				let v = 0;
				for (const t of steps) {
					const [nx, nv] = springStep(x, v, t);
					expect(nx).toBeGreaterThanOrEqual(-1e-9);
					expect(nx).toBeLessThanOrEqual(x + 1e-9);
					[x, v] = [nx, nv];
				}
			})
		);
		let [x, v] = [200, 0];
		for (let i = 0; i < 60; i++) [x, v] = springStep(x, v, 1 / 60);
		expect(x).toBeLessThan(1);
	});

	it('starts gently: the first frame covers only a small part of the distance', () => {
		const [x] = springStep(100, 0, 1 / 60);
		expect(100 - x).toBeLessThan(3);
	});
});
