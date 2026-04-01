import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	server: {
		fs: {
			allow: ['convex']
		}
	},
	optimizeDeps: {
		include: ['convex', 'convex/server', 'convex/browser', 'convex/values', 'convex-svelte']
	}
});
