<script lang="ts">
	let { path, title, label }: { path: string; title: string; label: string } = $props();
	let copied = $state(false);

	async function copy() {
		// OBS browser sources often resolve `localhost` to IPv4 only.
		const origin = location.origin.replace('//localhost', '//127.0.0.1');
		await navigator.clipboard.writeText(origin + path);
		copied = true;
		setTimeout(() => (copied = false), 1500);
	}
</script>

<button type="button" class="ghost" {title} onclick={copy}>{copied ? 'Copied!' : label}</button>
