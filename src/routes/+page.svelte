<script lang="ts">
	import { authStore } from '$lib/stores/auth.svelte';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	// Root page — redirect based on auth state
	onMount(() => {
		const check = setInterval(() => {
			if (authStore.isLoaded) {
				clearInterval(check);
				if (!authStore.isSignedIn) {
					goto('/login');
				}
			}
		}, 100);
		return () => clearInterval(check);
	});
</script>

<svelte:head>
	<title>ToDo3</title>
</svelte:head>
