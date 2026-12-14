import { describe, expect, it, vi } from 'vitest';
import { pickProps } from './pick.ts';

describe('pickProps', () => {
	const on = (link: boolean) => ({ closest: () => (link ? {} : null) }) as unknown as Element;

	it('picks on the left button going down, and ignores other buttons', () => {
		const pick = vi.fn();
		const p = pickProps(pick);
		p.onpointerdown({ button: 2, target: on(false) } as unknown as PointerEvent);
		expect(pick).not.toHaveBeenCalled();
		p.onpointerdown({ button: 0, target: on(false) } as unknown as PointerEvent);
		expect(pick).toHaveBeenCalledTimes(1);
	});

	it('picks from the keyboard', () => {
		const pick = vi.fn();
		const p = pickProps(pick);
		for (const key of ['Enter', ' ', 'a']) p.onkeydown({ key, target: on(false), preventDefault() {} } as unknown as KeyboardEvent);
		expect(pick).toHaveBeenCalledTimes(2);
	});

	it('leaves links alone', () => {
		const pick = vi.fn();
		const p = pickProps(pick);
		p.onpointerdown({ button: 0, target: on(true) } as unknown as PointerEvent);
		p.onkeydown({ key: 'Enter', target: on(true) } as unknown as KeyboardEvent);
		expect(pick).not.toHaveBeenCalled();
	});
});
