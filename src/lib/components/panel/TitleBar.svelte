<script lang="ts">
	import CopyButton from './CopyButton.svelte';

	let { hasFeatured, sidebarOpen, ontogglesidebar, onclear }: { hasFeatured: boolean; sidebarOpen: boolean; ontogglesidebar: () => void; onclear: () => void } = $props();
</script>

<!-- In the desktop app this bar is the window's title bar: the empty parts drag the window, and the
     system's window buttons are drawn on the right (the browser reports their space via env()). -->
<header>
	<button type="button" class="ghost icon" title="Show or hide the sidebar" aria-pressed={sidebarOpen} onclick={ontogglesidebar}>
		<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
			<path fill="currentColor" d="M2 3h12v1H2zm0 4.5h12v1H2zM2 12h12v1H2z" />
		</svg>
	</button>
	<span class="brand"><i aria-hidden="true"></i>StreamChat</span>
	<span class="spacer"></span>
	{#if hasFeatured}
		<button type="button" class="ghost" onclick={onclear} title="Esc">Clear overlay</button>
	{/if}
	<CopyButton path="/chat" label="Copy /chat URL" title="OBS browser source: live chat" />
	<CopyButton path="/focused" label="Copy /focused URL" title="OBS browser source: clicked message" />
</header>

<style>
	header {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		height: var(--title-height);
		box-sizing: border-box;
		padding-left: max(0.5rem, env(titlebar-area-x, 0px));
		padding-right: max(0.5rem, calc(100vw - env(titlebar-area-x, 0px) - env(titlebar-area-width, 100vw)));
		background: var(--bg);
		border-bottom: 1px solid var(--line);
		user-select: none;
		-webkit-app-region: drag;
	}
	/* Things you click must not start a window drag. */
	header :global(button) {
		-webkit-app-region: no-drag;
	}
	.icon {
		padding: 0.3rem 0.4rem;
		line-height: 0;
	}
	.icon[aria-pressed='true'] {
		color: var(--accent);
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.8rem;
		font-weight: 600;
		letter-spacing: 0.02em;
	}
	.brand i {
		width: 0.65rem;
		height: 0.65rem;
		border-radius: 3px;
		background: var(--accent);
		box-shadow: 0 0 8px var(--accent);
	}
	.spacer {
		flex: 1;
	}
</style>
