<script lang="ts">
	import { AppState } from '#lib/client/app-state.svelte.ts';
	import { ChatHub } from '#lib/client/chat-hub.svelte.ts';
	import ChatFeed from '#lib/components/overlay/ChatFeed.svelte';
	import '#lib/styles/overlay.css';
	import '#lib/styles/chat/index.css';

	const app = new AppState();
	const hub = new ChatHub({ spread: true });

	$effect(() => {
		app.start();
		return () => {
			app.stop();
			hub.disconnectAll();
		};
	});
	// Follow whatever the main app is connected to.
	$effect(() => hub.follow(app.sources));
	// Slowed down only if the control panel says so ("Slow down the /chat overlay"), at its own speed.
	$effect(() => hub.setPace(app.pace.overlay ? app.pace.overlayPerSecond : null, app.pace.skip));
</script>

<svelte:head>
	<title>StreamChat chat</title>
</svelte:head>

<ChatFeed messages={hub.shown} look={app.look.chat} />
