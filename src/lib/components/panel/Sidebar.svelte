<script lang="ts">
	import ConnectionCard from '../settings/ConnectionCard.svelte';
	import EmoteLaneSettings from '../settings/EmoteLaneSettings.svelte';
	import FocusSettings from '../settings/FocusSettings.svelte';
	import OverlayStyleSettings from '../settings/OverlayStyleSettings.svelte';
	import PaceSettings from '../settings/PaceSettings.svelte';
	import Section from '../settings/Section.svelte';
	import type { AppState } from '#lib/client/app-state.svelte.ts';
	import type { ChatHub } from '#lib/client/chat-hub.svelte.ts';
	import type { Preferences } from '#lib/client/preferences.svelte.ts';
	import { PLATFORM_IDS } from '#lib/shared/platforms.ts';
	import type { Platform } from '#lib/shared/types.ts';

	let {
		hub,
		app,
		prefs,
		inputs = $bindable(),
		onconnect,
		ondisconnect
	}: {
		hub: ChatHub;
		app: AppState;
		prefs: Preferences;
		inputs: Record<Platform, string>;
		onconnect: (platform: Platform, value: string) => void;
		ondisconnect: (platform: Platform) => void;
	} = $props();
</script>

<aside>
	<Section title="Connections">
		{#each PLATFORM_IDS as id (id)}
			<ConnectionCard platform={id} chat={hub.chats[id]} bind:value={inputs[id]} onconnect={(v) => onconnect(id, v)} ondisconnect={() => ondisconnect(id)} />
		{/each}
	</Section>
	<Section title="Overlay style"><OverlayStyleSettings look={prefs.look} onchange={(next) => prefs.setLook(next)} /></Section>
	<Section title="Focused message"><FocusSettings settings={app.settings} onchange={(next) => prefs.setFocus(next)} /></Section>
	<Section title="Chat speed"><PaceSettings pace={prefs.pace} onchange={(next) => prefs.setPace(next)} /></Section>
	<Section title="Emote lane"><EmoteLaneSettings on={prefs.lane} onchange={(on) => prefs.setLane(on)} /></Section>
</aside>

<style>
	aside {
		width: 19rem;
		flex: none;
		overflow-y: auto;
		border-right: 1px solid var(--line);
		background: var(--bg);
	}
</style>
