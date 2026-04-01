<script lang="ts">
	import { authStore } from '$lib/stores/auth.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import ThemeToggle from '$lib/components/ui/ThemeToggle.svelte';
	import ToastContainer from '$lib/components/toast/ToastContainer.svelte';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	let signInEl: HTMLDivElement;

	onMount(() => {
		// If already signed in, redirect
		const checkAuth = setInterval(() => {
			if (authStore.isLoaded) {
				clearInterval(checkAuth);
				if (authStore.isSignedIn) {
					goto('/');
				} else {
					toastStore.warning('Please sign in to continue');
					if (signInEl) {
						authStore.mountSignIn(signInEl);
					}
				}
			}
		}, 100);

		return () => {
			clearInterval(checkAuth);
			if (signInEl) authStore.unmountSignIn(signInEl);
		};
	});
</script>

<svelte:head>
	<title>ToDo3 — Sign In</title>
</svelte:head>

<div class="login-page">
	<!-- Theme toggle in corner -->
	<div class="login-theme-toggle">
		<ThemeToggle />
	</div>
	<!-- Decorative background grain -->
	<div class="grain"></div>

	<div class="login-container animate-slide-up">
		<!-- Branding -->
		<div class="brand">
			<h1 class="font-[var(--font-display)] text-5xl tracking-tight text-[var(--color-ink-primary)]">
				ToDo<span class="text-[var(--color-accent)]">3</span>
			</h1>
			<p class="font-[var(--font-body)] text-sm text-[var(--color-ink-muted)] mt-2 tracking-wide">
				Three things. Every day. That's all.
			</p>
		</div>

		<!-- Clerk sign-in mount point -->
		<div bind:this={signInEl} class="clerk-mount"></div>
	</div>

	<!-- Bottom quote -->
	<p class="fixed bottom-8 left-1/2 -translate-x-1/2 text-xs text-[var(--color-ink-ghost)] font-[var(--font-body)] tracking-widest uppercase">
		Focus is a practice, not a talent
	</p>
</div>

<ToastContainer />

<style>
	.login-page {
		min-height: 100dvh;
		display: flex;
		align-items: center;
		justify-content: center;
		background-color: var(--color-surface-0);
		position: relative;
		overflow: hidden;
	}

	.grain {
		position: fixed;
		inset: 0;
		opacity: 0.03;
		pointer-events: none;
		background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
		background-repeat: repeat;
		background-size: 256px 256px;
	}

	.login-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2.5rem;
		padding: 3rem;
	}

	.brand {
		text-align: center;
	}

	.clerk-mount {
		min-height: 200px;
		min-width: 300px;
	}

	.login-theme-toggle {
		position: fixed;
		top: 1rem;
		right: 1rem;
		z-index: 10;
	}
</style>
