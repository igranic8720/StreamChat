import { describe, expect, it, vi } from 'vitest';
import { pickProps } from './pick.ts';

describe('pickProps', () => {
	it('picks on the left button going down, once (the click that follows is ignored)', () => {
		const pick = vi.fn();
		const p = pickProps(pick);
		p.onpointerdown({ button: 0 } as PointerEvent);
		p.onclick({ detail: 1 } as MouseEvent);
		expect(pick).toHaveBeenCalledTimes(1);
	});

	it('picks from the keyboard, and ignores other mouse buttons', () => {
		const pick = vi.fn();
		const p = pickProps(pick);
		p.onpointerdown({ button: 2 } as PointerEvent);
		expect(pick).not.toHaveBeenCalled();
		p.onclick({ detail: 0 } as MouseEvent);
		expect(pick).toHaveBeenCalledTimes(1);
	});
});
