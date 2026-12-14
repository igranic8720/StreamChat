/**
 * Handlers for picking a message row. It acts as soon as the mouse button goes down: in a moving list
 * the row can change between press and release, and the browser then drops the click altogether.
 * Keyboard "clicks" (Enter/Space) have no press, so they are handled as clicks.
 */
export const pickProps = (pick: () => void) => ({
	onpointerdown: (e: PointerEvent) => {
		if (e.button === 0) pick();
	},
	onclick: (e: MouseEvent) => {
		if (e.detail === 0) pick();
	}
});
