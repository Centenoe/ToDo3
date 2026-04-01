<script lang="ts">
	import { setupConvex, useConvexClient } from 'convex-svelte';
	import { authStore } from '$lib/stores/auth.svelte';
	import { themeStore } from '$lib/stores/theme.svelte';
	import { browser } from '$app/environment';
	import './layout.css';

	// Initialize theme (reads localStorage / prefers-color-scheme)
	void themeStore;

	// Initialize Convex client
	const CONVEX_URL = import.meta.env.VITE_PUBLIC_CONVEX_URL;
	if (CONVEX_URL) {
		setupConvex(CONVEX_URL);
	}

	// Get Convex client synchronously during component init (required for getContext)
	const client = CONVEX_URL ? useConvexClient() : null;

	let { children } = $props();

	// Initialize Clerk + wire auth to Convex
	if (browser) {
		authStore.init().then(() => {
			if (client && authStore.isLoaded) {
				client.setAuth(authStore.getTokenProvider());
			}
		}).catch((err) => {
			console.error('Failed to initialize Clerk:', err);
		});
	}
</script>

<div class="min-h-dvh bg-[var(--color-surface-0)] text-[var(--color-ink-primary)]">
	{@render children()}
</div>
