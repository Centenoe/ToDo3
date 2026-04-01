<script lang="ts">
	import { useQuery, useConvexClient } from 'convex-svelte';
	import { api } from '$convex/_generated/api.js';
	import { fly } from 'svelte/transition';

	let { profileId }: { profileId: string } = $props();

	const client = useConvexClient();

	const today = new Date();
	const todayStr = today.toISOString().slice(0, 10);

	// Compute Monday of this week
	function getMonday(d: Date): Date {
		const day = d.getDay();
		const diff = d.getDate() - day + (day === 0 ? -6 : 1);
		const mon = new Date(d);
		mon.setDate(diff);
		return mon;
	}

	let weekOffset = $state(0);

	const weekStart = $derived(() => {
		const mon = getMonday(new Date());
		mon.setDate(mon.getDate() + weekOffset * 7);
		return mon;
	});

	const weekStartStr = $derived(weekStart().toISOString().slice(0, 10));

	// Generate 7 day entries
	const days = $derived(() => {
		const start = weekStart();
		return Array.from({ length: 7 }, (_, i) => {
			const d = new Date(start);
			d.setDate(d.getDate() + i);
			const dateStr = d.toISOString().slice(0, 10);
			return {
				date: dateStr,
				dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
				dayNum: d.getDate(),
				isToday: dateStr === todayStr,
				isPast: dateStr < todayStr,
			};
		});
	});

	const weekTasks = useQuery(api.tasks.getForWeek, () => ({
		profileId: profileId as any,
		weekStartDate: weekStartStr,
	}));

	function prevWeek() { weekOffset -= 1; }
	function nextWeek() { weekOffset += 1; }
	function thisWeek() { weekOffset = 0; }

	// Adding task to a future day
	let addingDay = $state<string | null>(null);
	let addText = $state('');

	async function addTaskToDay(date: string) {
		if (!addText.trim()) {
			addingDay = null;
			return;
		}
		await client.mutation(api.tasks.create, {
			profileId: profileId as any,
			text: addText.trim(),
			date,
		});
		addText = '';
		addingDay = null;
	}

	async function toggleTask(taskId: string) {
		await client.mutation(api.tasks.toggleComplete, { taskId: taskId as any });
	}

	const weekLabel = $derived(() => {
		const start = weekStart();
		const end = new Date(start);
		end.setDate(end.getDate() + 6);
		const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
		return `${fmt(start)} – ${fmt(end)}`;
	});
</script>

<div class="week-view" transition:fly={{ x: 20, duration: 250 }}>
	<!-- Week nav -->
	<div class="week-nav">
		<button class="nav-btn" onclick={prevWeek} aria-label="Previous week">
			<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5">
				<polyline points="9,2 4,7 9,12" />
			</svg>
		</button>
		<span class="week-label">{weekLabel()}</span>
		{#if weekOffset !== 0}
			<button class="today-btn" onclick={thisWeek}>This week</button>
		{/if}
		<button class="nav-btn" onclick={nextWeek} aria-label="Next week">
			<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5">
				<polyline points="5,2 10,7 5,12" />
			</svg>
		</button>
	</div>

	<!-- Grid -->
	<div class="grid">
		{#each days() as day (day.date)}
			{@const dayTasks = (weekTasks.data as any)?.[day.date] ?? []}
			<div
				class="day-column"
				class:is-today={day.isToday}
				class:is-past={day.isPast}
			>
				<div class="day-header">
					<span class="day-name">{day.dayName}</span>
					<span class="day-num" class:today-num={day.isToday}>{day.dayNum}</span>
				</div>

				<div class="day-tasks">
					{#each dayTasks as task (task._id)}
						<button
							class="mini-task"
							class:completed={task.isCompleted}
							onclick={() => toggleTask(task._id)}
							disabled={day.isPast}
						>
							<span class="mini-check" class:checked={task.isCompleted}>
								{#if task.isCompleted}✓{/if}
							</span>
							<span class="mini-text">{task.text}</span>
						</button>
					{/each}

					<!-- Add task (non-past days) -->
					{#if !day.isPast}
						{#if addingDay === day.date}
							<div class="add-inline" transition:fly={{ y: 4, duration: 150 }}>
								<input
									class="add-inline-input"
									type="text"
									placeholder="Task…"
									bind:value={addText}
									onkeydown={(e) => {
										if (e.key === 'Enter') addTaskToDay(day.date);
										if (e.key === 'Escape') { addingDay = null; addText = ''; }
									}}
									onblur={() => addTaskToDay(day.date)}
								/>
							</div>
						{:else}
							<!-- svelte-ignore a11y_no_static_element_interactions -->
							<div
								class="add-trigger"
								onclick={() => { addingDay = day.date; addText = ''; }}
								onkeydown={(e) => { if (e.key === 'Enter') { addingDay = day.date; addText = ''; } }}
							>
								+
							</div>
						{/if}
					{/if}
				</div>

				{#if dayTasks.length > 0}
					<div class="day-count">
						{dayTasks.filter((t: any) => t.isCompleted).length}/{dayTasks.length}
					</div>
				{/if}
			</div>
		{/each}
	</div>
</div>

<style>
	.week-view {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	/* ── Nav ── */
	.week-nav {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.nav-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border-radius: var(--radius-full);
		border: 1px solid var(--color-surface-2);
		background: var(--color-surface-1);
		color: var(--color-ink-muted);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
		flex-shrink: 0;
	}

	.nav-btn:hover {
		background: var(--color-surface-2);
		color: var(--color-ink-primary);
	}

	.week-label {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		font-weight: 600;
		color: var(--color-ink-primary);
		flex: 1;
	}

	.today-btn {
		font-family: var(--font-body);
		font-size: 0.6875rem;
		font-weight: 600;
		color: var(--color-accent);
		background: none;
		border: none;
		cursor: pointer;
		padding: 0.25rem 0.5rem;
		border-radius: var(--radius-sm);
		transition: background var(--duration-fast);
	}

	.today-btn:hover {
		background: rgba(107, 127, 94, 0.08);
	}

	/* ── Grid ── */
	.grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 2px;
		background: var(--color-surface-2);
		border-radius: var(--radius-md);
		overflow: hidden;
	}

	.day-column {
		display: flex;
		flex-direction: column;
		background: var(--color-bg);
		min-height: 140px;
		padding: 0.5rem;
		gap: 0.25rem;
	}

	.day-column.is-today {
		background: rgba(107, 127, 94, 0.04);
	}

	.day-column.is-past {
		opacity: 0.6;
	}

	.day-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 0.375rem;
	}

	.day-name {
		font-family: var(--font-body);
		font-size: 0.625rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--color-ink-ghost);
	}

	.day-num {
		font-family: var(--font-body);
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--color-ink-muted);
	}

	.day-num.today-num {
		background: var(--color-ink-primary);
		color: var(--color-bg);
		width: 20px;
		height: 20px;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-full);
		font-size: 0.6875rem;
	}

	/* ── Tasks ── */
	.day-tasks {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.mini-task {
		display: flex;
		align-items: flex-start;
		gap: 0.375rem;
		padding: 0.25rem 0.25rem;
		border: none;
		background: none;
		cursor: pointer;
		text-align: left;
		border-radius: var(--radius-sm);
		transition: background var(--duration-fast);
	}

	.mini-task:hover:not(:disabled) {
		background: var(--color-surface-1);
	}

	.mini-task:disabled {
		cursor: default;
	}

	.mini-check {
		width: 12px;
		height: 12px;
		border: 1.5px solid var(--color-surface-3);
		border-radius: 2px;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.5rem;
		flex-shrink: 0;
		margin-top: 1px;
		transition: all var(--duration-fast);
	}

	.mini-check.checked {
		background: var(--color-accent);
		border-color: var(--color-accent);
		color: white;
	}

	.mini-text {
		font-family: var(--font-body);
		font-size: 0.6875rem;
		color: var(--color-ink-primary);
		line-height: 1.3;
		word-break: break-word;
	}

	.mini-task.completed .mini-text {
		text-decoration: line-through;
		color: var(--color-ink-ghost);
	}

	.add-trigger {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.25rem;
		font-size: 0.875rem;
		color: var(--color-ink-ghost);
		cursor: pointer;
		border-radius: var(--radius-sm);
		transition: all var(--duration-fast);
		opacity: 0;
	}

	.day-column:hover .add-trigger {
		opacity: 1;
	}

	.add-trigger:hover {
		background: var(--color-surface-1);
		color: var(--color-ink-muted);
	}

	.add-inline-input {
		width: 100%;
		font-family: var(--font-body);
		font-size: 0.6875rem;
		padding: 0.25rem;
		border: 1px solid var(--color-surface-3);
		border-radius: var(--radius-sm);
		background: white;
		color: var(--color-ink-primary);
		outline: none;
	}

	.day-count {
		font-family: var(--font-body);
		font-size: 0.5625rem;
		color: var(--color-ink-ghost);
		text-align: right;
		padding-top: 0.25rem;
		border-top: 1px solid var(--color-surface-1);
	}

	/* ── Responsive ── */
	@media (max-width: 768px) {
		.grid {
			grid-template-columns: repeat(7, minmax(80px, 1fr));
			overflow-x: auto;
			scroll-snap-type: x mandatory;
		}

		.day-column {
			scroll-snap-align: start;
			min-width: 80px;
		}
	}
</style>
