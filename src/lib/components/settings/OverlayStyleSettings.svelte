<script lang="ts">
	import Slider from './Slider.svelte';
	import { MAX_FOCUS_SIZE, MIN_FOCUS_SIZE, STYLES, type Look } from '#lib/shared/look.ts';

	let { look, onchange }: { look: Look; onchange: (next: Look) => void } = $props();
	const set = (patch: Partial<Look>) => onchange({ ...look, ...patch });
</script>

{#snippet picker(label: string, key: 'chat' | 'focus')}
	<label>
		<span>{label}</span>
		<select value={look[key]} onchange={(e) => set({ [key]: e.currentTarget.value })}>
			{#each STYLES as [id, name] (id)}<option value={id}>{name}</option>{/each}
		</select>
	</label>
{/snippet}

{@render picker('Chat on screen', 'chat')}
{@render picker('Focused message', 'focus')}
<Slider label="Max size" min={MIN_FOCUS_SIZE} max={MAX_FOCUS_SIZE} step={5} unit="%" value={look.focusSize} oninput={(focusSize) => set({ focusSize })} />

<style>
	label {
		display: grid;
		grid-template-columns: 7rem 1fr;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.8rem;
		color: var(--muted);
	}
	select {
		padding: 0.25rem 0.4rem;
		border: 1px solid var(--field-line);
		border-radius: 4px;
		background: var(--field);
		color: var(--text);
		font: inherit;
	}
</style>
