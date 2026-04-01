<script lang="ts">
	import { authStore } from '$lib/stores/auth.svelte';
	import { profileStore } from '$lib/stores/profile.svelte';
	import { useQuery, useConvexClient } from 'convex-svelte';
	import { api } from '$convex/_generated/api.js';
	import TaskList from '$lib/components/tasks/TaskList.svelte';
	import DailyInputModal from '$lib/components/modal/DailyInputModal.svelte';
	import ViewToggle from '$lib/components/views/ViewToggle.svelte';
	import WeekView from '$lib/components/views/WeekView.svelte';
	import { fly } from 'svelte/transition';

	const client = useConvexClient();

	// Today's date
	const today = new Date();
	const todayStr = today.toISOString().slice(0, 10);
	const dateStr = today.toLocaleDateString('en-US', {
		weekday: 'long',
		month: 'long',
		day: 'numeric',
	});

	const activeProfile = $derived(profileStore.activeProfile);
	const activeProfileId = $derived(profileStore.activeProfileId);

	// View toggle
	let currentView = $state<'list' | 'week'>('list');

	// Check if user already opened today (for active profile)
	const hasOpened = useQuery(
		api.dailyLogs.hasOpenedToday,
		() => activeProfileId ? { profileId: activeProfileId as any, date: todayStr } : 'skip'
	);

	// Show modal when profile is active but hasn't opened today yet
	let dismissed = $state(false);
	const showModal = $derived(
		!!activeProfileId && hasOpened.data === false && !dismissed
	);

	// Generate recurring tasks when day is opened
	let recurrenceGenerated = $state(false);
	$effect(() => {
		if (activeProfileId && (hasOpened.data === true || dismissed) && !recurrenceGenerated) {
			recurrenceGenerated = true;
			client.mutation(api.recurrence.generateForDate, {
				profileId: activeProfileId as any,
				date: todayStr,
			});
		}
	});

	function onModalDone() {
		dismissed = true;
	}
</script>

<svelte:head>
	<title>ToDo3 — Today</title>
</svelte:head>

{#if showModal && activeProfileId}
	<DailyInputModal
		profileId={activeProfileId}
		date={todayStr}
		onDone={onModalDone}
	/>
{/if}

<div class="dashboard animate-slide-up">
	<!-- Date header -->
	<div class="date-header">
		<div class="header-top">
			<div>
				<h1 class="page-title">{dateStr}</h1>
				<p class="subtitle">
					{#if activeProfile}
						{activeProfile.name} — {authStore.user?.firstName ?? 'there'}
					{:else if authStore.user}
						Welcome back, {authStore.user.firstName ?? 'there'}.
					{/if}
				</p>
			</div>
			{#if activeProfileId}
				<ViewToggle view={currentView} onchange={(v) => currentView = v} />
			{/if}
		</div>
	</div>

	<!-- Tasks -->
	<div class="tasks-area">
		{#if activeProfileId}
			{#key currentView}
				<div transition:fly={{ x: currentView === 'week' ? 20 : -20, duration: 200 }}>
					{#if currentView === 'list'}
						<TaskList profileId={activeProfileId} date={todayStr} />
					{:else}
						<WeekView profileId={activeProfileId} />
					{/if}
				</div>
			{/key}
		{:else}
			<div class="no-profile">
				<div class="no-profile-icon">☰</div>
				<p class="no-profile-text">No profile selected</p>
				<p class="no-profile-hint">
					Profiles appear in the header once your account is set up.
					If you don't see them, check that your Convex backend is running
					(<code>npx convex dev</code>).
				</p>
				<a href="/settings" class="no-profile-link">Go to Settings →</a>
			</div>
		{/if}
	</div>
</div>

<style>
	.dashboard {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}

	.date-header {
		padding-top: 1rem;
	}

	.header-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
	}

	.page-title {
		font-family: var(--font-display);
		font-size: 2.25rem;
		letter-spacing: -0.02em;
		color: var(--color-ink-primary);
		margin: 0;
	}

	.subtitle {
		font-family: var(--font-body);
		font-size: 0.875rem;
		color: var(--color-ink-muted);
		margin-top: 0.25rem;
	}

	.tasks-area {
		min-height: 30vh;
	}

	.no-profile {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 30vh;
		text-align: center;
		gap: 0.5rem;
	}

	.no-profile-icon {
		font-size: 2rem;
		color: var(--color-ink-ghost);
		opacity: 0.5;
		margin-bottom: 0.25rem;
	}

	.no-profile-text {
		font-family: var(--font-display);
		font-size: 1.25rem;
		color: var(--color-ink-muted);
	}

	.no-profile-hint {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		color: var(--color-ink-ghost);
		max-width: 320px;
		line-height: 1.5;
	}

	.no-profile-hint code {
		font-family: var(--font-mono);
		font-size: 0.75rem;
		background: var(--color-surface-1);
		padding: 0.125rem 0.375rem;
		border-radius: var(--radius-sm);
	}

	.no-profile-link {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		color: var(--color-accent);
		text-decoration: none;
		font-weight: 600;
		margin-top: 0.5rem;
		transition: color var(--duration-fast);
	}

	.no-profile-link:hover {
		color: var(--color-accent-light);
	}
</style>
