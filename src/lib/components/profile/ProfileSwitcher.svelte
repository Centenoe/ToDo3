<script lang="ts">
	import { profileStore } from '$lib/stores/profile.svelte';

	// Pill-style profile switcher
	const enabledProfiles = $derived(profileStore.profiles.filter((p) => p.isEnabled));
</script>

{#if enabledProfiles.length > 0}
	<div class="switcher" role="tablist" aria-label="Profile switcher">
		{#each enabledProfiles as profile (profile._id)}
			<button
				role="tab"
				aria-selected={profileStore.activeProfileId === profile._id}
				class="pill"
				class:active={profileStore.activeProfileId === profile._id}
				onclick={() => profileStore.switchTo(profile._id)}
			>
				{profile.name}
			</button>
		{/each}
	</div>
{/if}

<style>
	.switcher {
		display: flex;
		gap: 0.25rem;
		padding: 3px;
		background: var(--color-surface-1);
		border-radius: var(--radius-full);
		border: 1px solid var(--color-surface-2);
	}

	.pill {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		font-weight: 500;
		letter-spacing: -0.01em;
		padding: 0.375rem 1rem;
		border-radius: var(--radius-full);
		border: none;
		cursor: pointer;
		background: transparent;
		color: var(--color-ink-muted);
		transition:
			background var(--duration-fast) var(--ease-out-expo),
			color var(--duration-fast) var(--ease-out-expo),
			box-shadow var(--duration-fast) var(--ease-out-expo);
		white-space: nowrap;
	}

	.pill:hover:not(.active) {
		color: var(--color-ink-secondary);
		background: var(--color-surface-2);
	}

	.pill.active {
		background: var(--color-surface-0);
		color: var(--color-ink-primary);
		box-shadow: var(--shadow-sm);
		font-weight: 600;
	}

	.pill:focus-visible {
		outline: none;
		box-shadow: var(--shadow-focus);
	}
</style>
