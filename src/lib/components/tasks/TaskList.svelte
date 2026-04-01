<script lang="ts">
	import { useQuery, useConvexClient } from 'convex-svelte';
	import { api } from '$convex/_generated/api.js';
	import TaskItem from './TaskItem.svelte';
	import { fly } from 'svelte/transition';

	let { profileId, date, isPast = false }: {
		profileId: string;
		date: string;
		isPast?: boolean;
	} = $props();

	const client = useConvexClient();
	const tasks = useQuery(api.tasks.getByDate, () => ({
		profileId: profileId as any,
		date,
	}));

	let newTaskText = $state('');
	let adding = $state(false);

	const incompleteTasks = $derived(tasks.data?.filter((t: any) => !t.isCompleted) ?? []);
	const completedTasks = $derived(tasks.data?.filter((t: any) => t.isCompleted) ?? []);
	const totalTasks = $derived(tasks.data?.length ?? 0);
	const completedCount = $derived(completedTasks.length);

	async function addTask() {
		if (!newTaskText.trim() || !profileId) return;
		adding = true;
		try {
			await client.mutation(api.tasks.create, {
				profileId: profileId as any,
				text: newTaskText.trim(),
				date,
			});
			newTaskText = '';
		} finally {
			adding = false;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') addTask();
	}
</script>

<div class="task-list">
	<!-- Progress summary -->
	{#if totalTasks > 0}
		<div class="progress-bar-container" transition:fly={{ y: -4, duration: 200 }}>
			<div class="progress-info">
				<span class="progress-count">
					{completedCount} of {totalTasks}
				</span>
				{#if completedCount >= 3}
					<span class="streak-maintained">streak maintained ✓</span>
				{:else}
					<span class="streak-needed">{3 - completedCount} more for streak</span>
				{/if}
			</div>
			<div class="progress-track">
				<div
					class="progress-fill"
					class:complete={completedCount >= 3}
					style="width: {totalTasks === 0 ? 0 : (completedCount / totalTasks) * 100}%"
				></div>
			</div>
		</div>
	{/if}

	<!-- Loading skeleton -->
	{#if tasks.isLoading}
		<div class="skeleton-list">
			{#each [1, 2, 3] as _}
				<div class="skeleton-row"></div>
			{/each}
		</div>
	{:else}
		<!-- Incomplete tasks -->
		{#if incompleteTasks.length > 0}
			<div class="section">
				{#each incompleteTasks as task (task._id)}
					<TaskItem {task} {isPast} />
				{/each}
			</div>
		{/if}

		<!-- Add task input -->
		{#if !isPast}
			<div class="add-task-row">
				<div class="add-icon">+</div>
				<input
					class="add-input"
					type="text"
					placeholder="Add a task…"
					bind:value={newTaskText}
					onkeydown={handleKeydown}
					disabled={adding}
				/>
			</div>
		{/if}

		<!-- Completed tasks -->
		{#if completedTasks.length > 0}
			<div class="section completed-section">
				<div class="section-label">
					Completed ({completedTasks.length})
				</div>
				{#each completedTasks as task (task._id)}
					<TaskItem {task} {isPast} />
				{/each}
			</div>
		{/if}

		<!-- Empty state -->
		{#if totalTasks === 0 && !isPast}
			<div class="empty-state" transition:fly={{ y: 8, duration: 300 }}>
				<div class="empty-icon">☐</div>
				<p class="empty-text">No tasks yet.</p>
				<p class="empty-hint">Type above to add your first task, or use the daily input to start with 3.</p>
			</div>
		{/if}
	{/if}
</div>

<style>
	.task-list {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	/* ── Progress ── */
	.progress-bar-container {
		margin-bottom: 1rem;
	}

	.progress-info {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 0.375rem;
	}

	.progress-count {
		font-family: var(--font-body);
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--color-ink-muted);
	}

	.streak-maintained {
		font-family: var(--font-body);
		font-size: 0.6875rem;
		font-weight: 600;
		color: var(--color-accent);
		animation: fade-in var(--duration-normal) var(--ease-out-expo);
	}

	.streak-needed {
		font-family: var(--font-body);
		font-size: 0.6875rem;
		color: var(--color-ink-ghost);
	}

	.progress-track {
		height: 3px;
		background: var(--color-surface-2);
		border-radius: var(--radius-full);
		overflow: hidden;
	}

	.progress-fill {
		height: 100%;
		background: var(--color-surface-3);
		border-radius: var(--radius-full);
		transition: width var(--duration-slow) var(--ease-out-expo);
	}

	.progress-fill.complete {
		background: var(--color-accent);
	}

	/* ── Sections ── */
	.section {
		display: flex;
		flex-direction: column;
	}

	.completed-section {
		margin-top: 1.5rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-surface-2);
	}

	.section-label {
		font-family: var(--font-body);
		font-size: 0.6875rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--color-ink-ghost);
		padding: 0 0.75rem;
		margin-bottom: 0.25rem;
	}

	/* ── Add task ── */
	.add-task-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.5rem 0.75rem;
		margin-top: 0.25rem;
		border-radius: var(--radius-md);
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.add-task-row:focus-within {
		background: var(--color-surface-1);
	}

	.add-icon {
		font-size: 1.125rem;
		color: var(--color-ink-ghost);
		font-weight: 300;
		width: 20px;
		text-align: center;
		flex-shrink: 0;
	}

	.add-input {
		flex: 1;
		font-family: var(--font-body);
		font-size: 0.9375rem;
		padding: 0.25rem 0;
		border: none;
		background: transparent;
		color: var(--color-ink-primary);
		outline: none;
	}

	.add-input::placeholder {
		color: var(--color-ink-ghost);
	}

	/* ── Empty ── */
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 3rem 1rem;
		text-align: center;
	}

	.empty-icon {
		font-size: 2rem;
		color: var(--color-ink-ghost);
		margin-bottom: 0.75rem;
		opacity: 0.5;
	}

	.empty-text {
		font-family: var(--font-body);
		font-size: 0.9375rem;
		color: var(--color-ink-muted);
		margin-bottom: 0.25rem;
	}

	.empty-hint {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		color: var(--color-ink-ghost);
		max-width: 280px;
	}

	/* ── Skeleton ── */
	.skeleton-list {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.skeleton-row {
		height: 40px;
		border-radius: var(--radius-md);
		background: linear-gradient(90deg, var(--color-surface-1) 25%, var(--color-surface-2) 50%, var(--color-surface-1) 75%);
		background-size: 200% 100%;
		animation: shimmer 1.5s infinite;
	}

	@keyframes shimmer {
		0% { background-position: 200% 0; }
		100% { background-position: -200% 0; }
	}
</style>
