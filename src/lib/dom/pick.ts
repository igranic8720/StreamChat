/**
 * Handlers for picking a message row. It acts as soon as the mouse button goes down: in a moving list
 * the row can change between press and release, and the browser then drops the click altogether.
 * Enter and Space pick from the keyboard. A link inside the row only opens; it doesn't pick.
 */
const onLink = (e: Event) => !!(e.target as Element | null)?.closest?.('a');

export const pickProps = (pick: () => void) => ({
	onpointerdown: (e: PointerEvent) => {
		if (e.button === 0 && !onLink(e)) pick();
	},
	onkeydown: (e: KeyboardEvent) => {
		if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat || onLink(e)) return;
		e.preventDefault(); // Space would scroll the list
		pick();
	}
});
