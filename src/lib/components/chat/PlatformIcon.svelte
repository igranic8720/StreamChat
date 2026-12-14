<script lang="ts">
	import { PLATFORMS } from '#lib/shared/platforms.ts';
	import type { Platform } from '#lib/shared/types.ts';

	let { platform, size = 16 }: { platform: Platform; size?: number } = $props();
	const info = $derived(PLATFORMS[platform]);
</script>

<svg role="img" aria-label={info.label} viewBox="0 0 24 24" width={size} height={size} style:flex="none">
	<title>{info.label}</title>
	<rect width="24" height="24" rx="5" fill={info.accent} />
	<path d={info.icon} fill={info.glyph} transform="translate(4 4) scale(0.667)" />
</svg>
