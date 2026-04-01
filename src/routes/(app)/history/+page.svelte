<script lang="ts">
	import { profileStore } from '$lib/stores/profile.svelte';
	import { useQuery } from 'convex-svelte';
	import { api } from '$convex/_generated/api.js';
	import TaskList from '$lib/components/tasks/TaskList.svelte';
	import StreakHeatmap from '$lib/components/streak/StreakHeatmap.svelte';
	import { fly } from 'svelte/transition';

	const activeProfileId = $derived(profileStore.activeProfileId);

	// Date navigation state
	const today = new Date();
	const todayStr = today.toISOString().slice(0, 10);

	let selectedDate = $state(todayStr);

	const selectedDateObj = $derived(new Date(selectedDate + 'T00:00:00'));
	const isPast = $derived(selectedDate < todayStr);
	const isToday = $derived(selectedDate === todayStr);

	const formattedDate = $derived(
		selectedDateObj.toLocaleDateString('en-US', {
			weekday: 'long',
			month: 'long',
			day: 'numeric',
			year: selectedDateObj.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
		})
	);

	function prevDay() {
		const d = new Date(selectedDate + 'T00:00:00');
		d.setDate(d.getDate() - 1);
		selectedDate = d.toISOString().slice(0, 10);
	}

	function nextDay() {
		if (isToday) return;
		const d = new Date(selectedDate + 'T00:00:00');
		d.setDate(d.getDate() + 1);
		selectedDate = d.toISOString().slice(0, 10);
	}

	function goToToday() {
		selectedDate = todayStr;
	}
</script>

<svelte:head>
	<title>ToDo3 — History</title>
</svelte:head>

<div class="history animate-slide-up">
	<h1 class="page-title">History</h1>

	<!-- Heatmap -->
	{#if activeProfileId}
		<div class="heatmap-section">
			<StreakHeatmap profileId={activeProfileId} />
		</div>
	{/if}

	<!-- Date navigator -->
	<div class="date-nav">
		<button class="nav-btn" onclick={prevDay} aria-label="Previous day">
			<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
				<polyline points="10,3 5,8 10,13" />
			</svg>
		</button>

		<div class="date-display">
			<span class="date-text">{formattedDate}</span>
			{#if isPast}
				<span class="past-badge">read-only</span>
			{/if}
			{#if isToday}
				<span class="today-badge">today</span>
			{/if}
		</div>

		<button class="nav-btn" onclick={nextDay} disabled={isToday} aria-label="Next day">
			<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
				<polyline points="6,3 11,8 6,13" />
			</svg>
		</button>
	</div>

	<!-- Jump to today -->
	{#if !isToday}
		<button class="today-link" onclick={goToToday} transition:fly={{ y: -4, duration: 200 }}>
			Jump to today →
		</button>
	{/if}

	<!-- Tasks -->
	<div class="tasks-section">
		{#if activeProfileId}
			{#key selectedDate}
				<div transition:fly={{ x: 12, duration: 200 }}>
					<TaskList profileId={activeProfileId} date={selectedDate} {isPast} />
				</div>
			{/key}
		{:else}
			<p class="no-profile">Select a profile to view history.</p>
		{/if}
	</div>
</div>

<style>
	.history {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	.page-title {
		font-family: var(--font-display);
		font-size: 2rem;
		letter-spacing: -0.02em;
		color: var(--color-ink-primary);
		margin: 0;
		padding-top: 1rem;
	}

	.heatmap-section {
		padding: 1rem;
		background: var(--color-surface-1);
		border-radius: var(--radius-md);
	}

	/* ── Date navigator ── */
	.date-nav {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.75rem 0;
	}

	.nav-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		border-radius: var(--radius-full);
		border: 1px solid var(--color-surface-2);
		background: var(--color-surface-1);
		color: var(--color-ink-muted);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
		flex-shrink: 0;
	}

	.nav-btn:hover:not(:disabled) {
		background: var(--color-surface-2);
		color: var(--color-ink-primary);
	}

	.nav-btn:disabled {
		opacity: 0.3;
		cursor: not-allowed;
	}

	.date-display {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex: 1;
	}

	.date-text {
		font-family: var(--font-body);
		font-size: 0.9375rem;
		font-weight: 600;
		color: var(--color-ink-primary);
	}

	.past-badge,
	.today-badge {
		font-family: var(--font-body);
		font-size: 0.625rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		padding: 0.125rem 0.375rem;
		border-radius: var(--radius-sm);
	}

	.past-badge {
		background: var(--color-surface-2);
		color: var(--color-ink-ghost);
	}

	.today-badge {
		background: rgba(107, 127, 94, 0.12);
		color: var(--color-accent);
	}

	.today-link {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		color: var(--color-accent);
		background: none;
		border: none;
		cursor: pointer;
		padding: 0;
		text-align: left;
		transition: opacity var(--duration-fast);
	}

	.today-link:hover {
		opacity: 0.7;
	}

	.tasks-section {
		min-height: 20vh;
	}

	.no-profile {
		font-family: var(--font-body);
		font-size: 0.875rem;
		color: var(--color-ink-ghost);
		text-align: center;
		padding: 3rem;
	}
</style>
