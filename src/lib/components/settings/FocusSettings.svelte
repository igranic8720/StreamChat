<script lang="ts">
	import Slider from './Slider.svelte';
	import { playSound } from '#lib/client/sounds.ts';
	import { MAX_SECONDS, MIN_SECONDS, SOUNDS, type FocusSettings } from '#lib/shared/focus.ts';

	let { settings, onchange }: { settings: FocusSettings; onchange: (next: FocusSettings) => void } = $props();

	let audio: AudioContext | undefined;
	function set(patch: Partial<FocusSettings>, preview = false) {
		const next = { ...settings, ...patch };
		onchange(next);
		if (preview) {
			audio ??= new AudioContext();
			playSound(audio, next.sound, next.volume);
		}
	}
</script>

<span class="label">Sound</span>
<div class="sounds" role="radiogroup" aria-label="Sound">
	{#each SOUNDS as s (s.id)}
		<button type="button" role="radio" aria-checked={settings.sound === s.id} class:primary={settings.sound === s.id} onclick={() => set({ sound: s.id }, true)}>
			{s.label}
		</button>
	{/each}
</div>
<Slider label="Volume" min={0} max={1} step={0.05} value={settings.volume} text="{Math.round(settings.volume * 100)}%" oninput={(volume) => set({ volume })} onchange={() => set({}, true)} />
<Slider label="Message time" min={MIN_SECONDS} max={MAX_SECONDS} unit="s" value={settings.seconds} oninput={(seconds) => set({ seconds })} />

<style>
	.sounds {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.sounds button {
		padding: 0.25rem 0.6rem;
		font-size: 0.8rem;
	}
	.label {
		font-size: 0.7rem;
		color: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.06em;
		margin-bottom: -0.35rem;
	}
</style>
