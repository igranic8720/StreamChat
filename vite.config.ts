import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	// Listen on IPv4 loopback: OBS browser sources often resolve `localhost` to 127.0.0.1 only.
	// Not `true`/0.0.0.0, which would expose the dev server to the whole network.
	server: { host: '127.0.0.1' },
	test: { include: ['src/**/*.test.ts'], environment: 'node' },
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// A plain Node server: `npm start`, and what the Electron app runs.
			adapter: adapter()
		})
	]
});
