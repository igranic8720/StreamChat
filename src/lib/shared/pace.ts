/**
 * The control panel's list shows at most `perSecond` messages a second (when `on`). The /chat overlay is
 * slowed separately, to `overlayPerSecond`, only when `overlay` is on. `skip` applies to both.
 */
export type Pace = { on: boolean; perSecond: number; skip: boolean; overlay: boolean; overlayPerSecond: number };
export const DEFAULT_PACE: Pace = { on: true, perSecond: 6, skip: false, overlay: false, overlayPerSecond: 2 };
export const MIN_PACE = 1;
export const MAX_PACE = 30;
/** The overlay can go slower than the list, in half steps. */
export const MIN_OVERLAY_PACE = 0.5;

/** Reads a saved pace, falling back to the defaults for anything missing or out of range. */
export function validatePace(v: any): Pace {
	const n = Math.round(Number(v?.perSecond));
	const o = Math.round(Number(v?.overlayPerSecond) * 2) / 2;
	return {
		on: typeof v?.on === 'boolean' ? v.on : DEFAULT_PACE.on,
		perSecond: n >= MIN_PACE && n <= MAX_PACE ? n : DEFAULT_PACE.perSecond,
		skip: typeof v?.skip === 'boolean' ? v.skip : DEFAULT_PACE.skip,
		overlay: typeof v?.overlay === 'boolean' ? v.overlay : DEFAULT_PACE.overlay,
		overlayPerSecond: o >= MIN_OVERLAY_PACE && o <= MAX_PACE ? o : DEFAULT_PACE.overlayPerSecond
	};
}
