<script lang="ts">
	import Checkbox from './Checkbox.svelte';
	import Slider from './Slider.svelte';
	import { MAX_PACE, MIN_OVERLAY_PACE, MIN_PACE, type Pace } from '#lib/shared/pace.ts';

	let { pace, onchange }: { pace: Pace; onchange: (next: Pace) => void } = $props();
	const set = (patch: Partial<Pace>) => onchange({ ...pace, ...patch });
</script>

<Checkbox label="Slow down fast chat" checked={pace.on} onchange={(on) => set({ on })} />
<Slider label="Max per second" min={MIN_PACE} max={MAX_PACE} disabled={!pace.on} value={pace.perSecond} oninput={(perSecond) => set({ perSecond })} />
<Checkbox label="Skip messages when chat is too fast" disabled={!pace.on} checked={pace.skip} onchange={(skip) => set({ skip })} />
<Checkbox label="Slow down the /chat overlay on stream" checked={pace.overlay} onchange={(overlay) => set({ overlay })} />
<Slider label="Overlay per second" min={MIN_OVERLAY_PACE} max={MAX_PACE} step={0.5} disabled={!pace.overlay} value={pace.overlayPerSecond} oninput={(overlayPerSecond) => set({ overlayPerSecond })} />
<p class="hint">
	{#if pace.skip}
		Fast chat shows only the newest messages; the rest are skipped.
	{:else}
		Nothing is skipped: a fast chat falls behind and catches up when it calms down.
	{/if}
	{#if pace.overlay}The /chat overlay on stream is slowed to its own speed above.{:else}The /chat overlay on stream shows everything.{/if}
</p>
