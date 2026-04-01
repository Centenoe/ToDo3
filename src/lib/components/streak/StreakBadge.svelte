<script lang="ts">
	import { useQuery } from 'convex-svelte';
	import { api } from '$convex/_generated/api.js';
	import { fly } from 'svelte/transition';

	let { profileId }: { profileId: string } = $props();

	const streak = useQuery(api.streaks.getByProfile, () => ({
		profileId: profileId as any,
	}));

	const current = $derived(streak.data?.currentStreak ?? 0);
	const longest = $derived(streak.data?.longestStreak ?? 0);
	let showTooltip = $state(false);
</script>

{#if streak.data}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="streak-badge"
		class:active={current > 0}
		onmouseenter={() => showTooltip = true}
		onmouseleave={() => showTooltip = false}
	>
		<span class="flame" class:lit={current > 0}>
			{#if current > 0}🔥{:else}○{/if}
		</span>
		<span class="count" class:has={current > 0}>
			{current}
		</span>

		{#if showTooltip}
			<div class="tooltip" transition:fly={{ y: -4, duration: 150 }}>
				<div class="tooltip-row">
					<span class="tooltip-label">Current</span>
					<span class="tooltip-val">{current} day{current !== 1 ? 's' : ''}</span>
				</div>
				<div class="tooltip-row">
					<span class="tooltip-label">Longest</span>
					<span class="tooltip-val">{longest} day{longest !== 1 ? 's' : ''}</span>
				</div>
			</div>
		{/if}
	</div>
{/if}

<style>
	.streak-badge {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.25rem 0.5rem;
		border-radius: var(--radius-full);
		background: var(--color-surface-1);
		cursor: default;
		user-select: none;
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.streak-badge.active {
		background: rgba(107, 127, 94, 0.1);
	}

	.flame {
		font-size: 0.75rem;
		line-height: 1;
	}

	.flame:not(.lit) {
		opacity: 0.4;
	}

	.count {
		font-family: var(--font-body);
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--color-ink-ghost);
	}

	.count.has {
		color: var(--color-accent);
	}

	/* ── Tooltip ── */
	.tooltip {
		position: absolute;
		top: calc(100% + 6px);
		right: 0;
		background: var(--color-ink-primary);
		color: var(--color-bg);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-md);
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		white-space: nowrap;
		z-index: 50;
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
	}

	.tooltip::before {
		content: '';
		position: absolute;
		top: -4px;
		right: 12px;
		width: 8px;
		height: 8px;
		background: var(--color-ink-primary);
		transform: rotate(45deg);
	}

	.tooltip-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.tooltip-label {
		font-family: var(--font-body);
		font-size: 0.625rem;
		font-weight: 500;
		opacity: 0.7;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.tooltip-val {
		font-family: var(--font-body);
		font-size: 0.6875rem;
		font-weight: 700;
	}
</style>
