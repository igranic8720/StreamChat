import { existsSync, readFileSync } from 'node:fs';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DEFAULT_LOOK, MAX_FOCUS_SIZE, MIN_FOCUS_SIZE, STYLES, validateLook } from './look.ts';

describe('validateLook', () => {
	it('always yields a known style and a size in range', () => {
		fc.assert(
			fc.property(fc.anything(), (v) => {
				const l = validateLook(v);
				expect(STYLES.map(([id]) => id)).toContain(l.focus);
				expect(STYLES.map(([id]) => id)).toContain(l.chat);
				expect(l.focusSize).toBeGreaterThanOrEqual(MIN_FOCUS_SIZE);
				expect(l.focusSize).toBeLessThanOrEqual(MAX_FOCUS_SIZE);
			})
		);
		expect(validateLook({ focus: 'neon', chat: 'gold', focusSize: 55 })).toEqual({ focus: 'neon', chat: 'gold', focusSize: 55 });
		expect(validateLook({ focus: 'nope', focusSize: 5 })).toEqual(DEFAULT_LOOK);
	});

	it('every style has a stylesheet on both sides', () => {
		for (const [id] of STYLES) {
			if (id === 'classic') continue;
			for (const kind of ['chat', 'focus']) expect(existsSync(`src/lib/styles/${kind}/${id}.css`), `${kind}/${id}.css`).toBe(true);
		}
	});
});

describe('style index files', () => {
	it('import every style', () => {
		for (const kind of ['chat', 'focus']) {
			const index = readFileSync(`src/lib/styles/${kind}/index.css`, 'utf8');
			for (const [id] of STYLES) if (id !== 'classic') expect(index, `${kind}: ${id}`).toContain(`'./${id}.css'`);
		}
	});
});
