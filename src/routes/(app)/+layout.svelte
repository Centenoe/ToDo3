<script lang="ts">
	import { authStore } from '$lib/stores/auth.svelte';
	import { profileStore } from '$lib/stores/profile.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import { themeStore } from '$lib/stores/theme.svelte';
	import ToastContainer from '$lib/components/toast/ToastContainer.svelte';
	import ProfileSwitcher from '$lib/components/profile/ProfileSwitcher.svelte';
	import StreakBadge from '$lib/components/streak/StreakBadge.svelte';
	import ThemeToggle from '$lib/components/ui/ThemeToggle.svelte';
	import { useQuery, useConvexClient } from 'convex-svelte';
	import { api } from '$convex/_generated/api.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';

	let { children } = $props();
	let userBtnEl: HTMLDivElement | undefined = $state();
	let mounted = $state(false);
	let userProvisioned = $state(false);

	const client = useConvexClient();
	const profiles = useQuery(api.profiles.list, () => ({}));

	onMount(() => {
		mounted = true;

		// Wait for Clerk to load, then enforce auth
		const check = setInterval(() => {
			if (authStore.isLoaded) {
				clearInterval(check);
				if (!authStore.isSignedIn) {
					toastStore.error('You must be logged in to access this page');
					goto('/login');
				} else {
					// Mount user button
					if (userBtnEl) authStore.mountUserButton(userBtnEl);
					// Provision user + default profiles on first login
					if (!userProvisioned) {
						client.mutation(api.users.getOrCreateUser, {}).then(() => {
							userProvisioned = true;
							toastStore.success('Welcome back!');
						}).catch((err: unknown) => {
							console.error('Failed to provision user:', err);
							toastStore.warning('Could not connect to backend — check Convex setup');
						});
					}
				}
			}
		}, 100);

		return () => {
			clearInterval(check);
			if (userBtnEl) authStore.unmountUserButton(userBtnEl);
			profileStore.stopAutoSwitch();
		};
	});

	// Sync profiles data into profileStore + start auto-switching
	$effect(() => {
		const data = profiles.data;
		if (data && data.length > 0) {
			untrack(() => {
				profileStore.setProfiles(data as any);
				profileStore.startAutoSwitch();
			});
		}
	});
</script>

{#if authStore.isLoaded && authStore.isSignedIn}
	<div class="app-shell">
		<!-- ── Header ── -->
		<header class="app-header">
			<a href="/" class="brand">
				<span class="font-[var(--font-display)] text-2xl tracking-tight">
					ToDo<span class="text-[var(--color-accent)]">3</span>
				</span>
			</a>

			<nav class="nav-links">
				<a
					href="/"
					class="nav-link"
					class:active={page.url?.pathname === '/'}
				>
					Today
				</a>
				<a
					href="/history"
					class="nav-link"
					class:active={page.url?.pathname.startsWith('/history')}
				>
					History
				</a>
				<a
					href="/settings"
					class="nav-link"
					class:active={page.url?.pathname.startsWith('/settings')}
				>
					Settings
				</a>
			</nav>

			<div class="header-right">
				<ProfileSwitcher />
				{#if profileStore.activeProfileId}
					<StreakBadge profileId={profileStore.activeProfileId} />
				{/if}
				<ThemeToggle />
				<div bind:this={userBtnEl} class="user-btn"></div>
			</div>
		</header>

		<!-- ── Main Content ── -->
		<main class="app-main animate-fade-in">
			{@render children()}
		</main>
	</div>
{:else}
	<!-- Loading state while Clerk initializes -->
	<div class="loading-shell">
		<div class="loading-pulse">
			<span class="font-[var(--font-display)] text-3xl tracking-tight text-[var(--color-ink-ghost)]">
				ToDo<span class="text-[var(--color-accent-light)]">3</span>
			</span>
		</div>
	</div>
{/if}

<ToastContainer />

<style>
	.app-shell {
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
	}

	.app-header {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.75rem 1.5rem;
		border-bottom: 1px solid var(--color-surface-2);
		background: color-mix(in srgb, var(--color-surface-0) 85%, transparent);
		position: sticky;
		top: 0;
		z-index: 100;
		backdrop-filter: blur(12px);
	}

	.brand {
		text-decoration: none;
		color: var(--color-ink-primary);
		flex-shrink: 0;
	}

	.nav-links {
		display: flex;
		gap: 0.25rem;
		margin-left: auto;
	}

	.nav-link {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		font-weight: 500;
		color: var(--color-ink-muted);
		text-decoration: none;
		padding: 0.375rem 0.875rem;
		border-radius: var(--radius-full);
		transition: all var(--duration-fast) ease;
		letter-spacing: 0.01em;
	}

	.nav-link:hover {
		color: var(--color-ink-primary);
		background: var(--color-surface-1);
	}

	.nav-link.active {
		color: var(--color-ink-primary);
		background: var(--color-surface-2);
	}

	.header-right {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-shrink: 0;
	}

	.user-btn {
		min-width: 28px;
		min-height: 28px;
	}

	.app-main {
		flex: 1;
		width: 100%;
		max-width: 56rem;
		margin: 0 auto;
		padding: 2rem;
		box-sizing: border-box;
	}

	/* Loading state */
	.loading-shell {
		min-height: 100dvh;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.loading-pulse {
		animation: pulse 2s ease-in-out infinite;
	}

	@keyframes pulse {
		0%, 100% { opacity: 0.4; }
		50% { opacity: 1; }
	}

	@media (max-width: 640px) {
		.app-header {
			padding: 0.625rem 0.75rem;
			gap: 0.5rem;
			flex-wrap: wrap;
		}

		.app-main {
			padding: 1.25rem;
		}

		.nav-links {
			order: 10;
			width: 100%;
			justify-content: center;
			border-top: 1px solid var(--color-surface-2);
			padding-top: 0.5rem;
			margin-left: 0;
		}

		.nav-link {
			font-size: 0.75rem;
			padding: 0.3rem 0.6rem;
		}
	}
</style>
