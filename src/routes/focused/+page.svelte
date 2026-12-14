<script lang="ts">
	import { untrack } from 'svelte';
	import FocusCard, { OUT_MS } from '#lib/components/overlay/FocusCard.svelte';
	import { AppState } from '#lib/client/app-state.svelte.ts';
	import { playSound } from '#lib/client/sounds.ts';
	import type { ChatMessage } from '#lib/shared/types.ts';
	import '#lib/styles/overlay.css';
	import '#lib/styles/focus/index.css';

	const app = new AppState();
	$effect(() => {
		app.start();
		return () => app.stop();
	});

	// The sound is chosen in the main app. OBS browser sources allow autoplay;
	// in a normal browser tab the first click is needed to unlock audio.
	let audio: AudioContext | undefined;
	function pop() {
		try {
			audio ??= new AudioContext();
			playSound(audio, app.settings.sound, app.settings.volume);
		} catch {
			// Audio unavailable; the visual still works.
		}
	}

	// Sequencing: the old card animates out first, then the new one pops in.
	// Raw, so each value from the server stays a distinct object (the card is keyed by it).
	let shown = $state.raw<ChatMessage | null>(null);
	let readyAt = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const keyOf = (m: ChatMessage | null) => (m ? m.platform + m.id : '');

	$effect(() => {
		const next = app.featured;
		clearTimeout(timer);
		if (keyOf(next) === keyOf(untrack(() => shown))) return;
		if (untrack(() => shown)) {
			shown = null;
			readyAt = Date.now() + OUT_MS;
		}
		if (next)
			timer = setTimeout(() => {
				shown = next;
				pop();
			}, Math.max(0, readyAt - Date.now()));
	});
</script>

<svelte:head>
	<title>StreamChat focused message</title>
</svelte:head>

<FocusCard msg={shown} seconds={app.settings.seconds} look={app.look} />
