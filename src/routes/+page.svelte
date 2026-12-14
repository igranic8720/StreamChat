<script lang="ts">
	import { onMount } from 'svelte';
	import { AppState } from '#lib/client/app-state.svelte.ts';
	import { ChatHub } from '#lib/client/chat-hub.svelte.ts';
	import { Preferences } from '#lib/client/preferences.svelte.ts';
	import EmoteLane from '#lib/components/panel/EmoteLane.svelte';
	import MessageList from '#lib/components/panel/MessageList.svelte';
	import Sidebar from '#lib/components/panel/Sidebar.svelte';
	import StatusBar from '#lib/components/panel/StatusBar.svelte';
	import TitleBar from '#lib/components/panel/TitleBar.svelte';
	import { PLATFORM_IDS } from '#lib/shared/platforms.ts';
	import type { Platform } from '#lib/shared/types.ts';
	import '#lib/styles/panel.css';

	const app = new AppState();
	const hub = new ChatHub();
	const prefs = new Preferences(app);

	// A message from a chat that is no longer connected leaves the stream overlay too.
	hub.onclose = (platform) => app.featured?.platform === platform && app.feature(null);

	let inputs = $state<Record<Platform, string>>({ twitch: '', youtube: '', kick: '' });
	let sidebarOpen = $state(true);

	function connect(platform: Platform, value: string) {
		if (!hub.connect(platform, value)) return;
		inputs[platform] = hub.chats[platform].channel;
		prefs.saveChannel(platform, inputs[platform]);
	}

	// Disconnecting on purpose also forgets the channel, so it doesn't come back on the next start.
	// (Closing the app or losing the connection keeps it.)
	function disconnect(platform: Platform) {
		hub.chats[platform].disconnect();
		inputs[platform] = '';
		prefs.saveChannel(platform, '');
	}

	// Esc clears the focused message.
	const onkeydown = (e: KeyboardEvent) => e.key === 'Escape' && app.featured && app.feature(null);

	onMount(() => {
		prefs.load();
		app.start();
		for (const id of PLATFORM_IDS) {
			const channel = prefs.channel(id);
			if (channel) connect(id, channel);
		}
		return () => {
			app.stop();
			hub.disconnectAll();
		};
	});

	$effect(() => hub.setLane(prefs.lane));
	// Slow down what the list shows (never the /chat overlay, which has its own setting).
	$effect(() => hub.setPace(prefs.pace.on ? prefs.pace.perSecond : null, prefs.pace.skip));
	// Let the /chat overlay follow whatever is connected here.
	$effect(() => void app.publish('sources', hub.active));
</script>

<svelte:head>
	<title>StreamChat</title>
</svelte:head>

<svelte:window {onkeydown} />

<div class="app">
	<TitleBar hasFeatured={!!app.featured} {sidebarOpen} ontogglesidebar={() => (sidebarOpen = !sidebarOpen)} onclear={() => app.feature(null)} />
	<div class="main">
		{#if sidebarOpen}
			<Sidebar {hub} {app} {prefs} bind:inputs onconnect={connect} ondisconnect={disconnect} />
		{/if}
		<MessageList messages={hub.shown} featured={app.featured} onpick={(msg) => app.toggle(msg)} />
		{#if prefs.lane}
			<EmoteLane messages={hub.lane} featured={app.featured} onpick={(msg) => app.toggle(msg)} />
		{/if}
	</div>
	<StatusBar {hub} paced={prefs.pace.on} />
</div>

<style>
	.app {
		display: flex;
		flex-direction: column;
		height: 100vh;
	}
	.main {
		display: flex;
		flex: 1;
		min-height: 0;
	}
</style>
