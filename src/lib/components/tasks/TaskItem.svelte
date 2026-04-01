<script lang="ts">
	import { useConvexClient, useQuery } from 'convex-svelte';
	import { api } from '$convex/_generated/api.js';
	import { fly } from 'svelte/transition';
	import TaskActions from './TaskActions.svelte';
	import SubtaskItem from './SubtaskItem.svelte';

	let { task, isPast = false }: {
		task: any;
		isPast?: boolean;
	} = $props();

	const client = useConvexClient();

	let editing = $state(false);
	let editText = $state('');
	let showNotes = $state(false);
	let notesText = $state('');
	let expanded = $state(false);
	let newSubtaskText = $state('');
	let completing = $state(false);

	// Subtasks query
	const subtasks = useQuery(api.tasks.getSubtasks, () => ({ parentTaskId: task._id }));

	const hasSubtasks = $derived((subtasks.data?.length ?? 0) > 0);
	const completedSubtasks = $derived(subtasks.data?.filter((s: any) => s.isCompleted).length ?? 0);

	async function toggleComplete() {
		if (isPast) return;
		completing = true;
		try {
			await client.mutation(api.tasks.toggleComplete, { taskId: task._id });
		} finally {
			setTimeout(() => { completing = false; }, 400);
		}
	}

	async function pushToNextDay() {
		await client.mutation(api.tasks.pushToNextDay, { taskId: task._id });
	}

	async function deleteTask() {
		await client.mutation(api.tasks.remove, { taskId: task._id });
	}

	function startEdit() {
		if (isPast) return;
		editing = true;
		editText = task.text;
	}

	async function saveEdit() {
		if (!editText.trim()) return;
		await client.mutation(api.tasks.update, { taskId: task._id, text: editText.trim() });
		editing = false;
	}

	function handleEditKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') saveEdit();
		if (e.key === 'Escape') { editing = false; }
	}

	function toggleNotes() {
		showNotes = !showNotes;
		if (showNotes) notesText = task.notes ?? '';
	}

	async function saveNotes() {
		await client.mutation(api.tasks.update, {
			taskId: task._id,
			notes: notesText.trim() || null,
		});
		showNotes = false;
	}

	async function addSubtask() {
		if (!newSubtaskText.trim()) return;
		await client.mutation(api.tasks.create, {
			profileId: task.profileId,
			text: newSubtaskText.trim(),
			date: task.date,
			parentTaskId: task._id,
		});
		newSubtaskText = '';
	}

	function handleSubtaskKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') addSubtask();
	}
</script>

<div
	class="task-row"
	class:completed={task.isCompleted}
	class:past={isPast}
	class:pushed={task.isPushed}
	transition:fly={{ y: 8, duration: 250 }}
>
	<div class="task-main">
		<!-- Checkbox -->
		<button
			class="checkbox"
			class:checked={task.isCompleted}
			class:animating={completing}
			onclick={toggleComplete}
			disabled={isPast}
			aria-label={task.isCompleted ? 'Mark incomplete' : 'Mark complete'}
		>
			{#if task.isCompleted}
				<svg class="check-svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
					<polyline points="20 6 9 17 4 12"/>
				</svg>
			{/if}
		</button>

		<!-- Task text -->
		<div class="task-content">
			{#if editing}
				<!-- svelte-ignore a11y_autofocus -->
				<input
					class="edit-input"
					type="text"
					bind:value={editText}
					onkeydown={handleEditKeydown}
					onblur={saveEdit}
					autofocus
				/>
			{:else}
				<span
					class="task-text"
					class:struck={task.isCompleted}
					ondblclick={startEdit}
					role="button"
					tabindex="0"
					onkeydown={(e) => { if (e.key === 'Enter') startEdit(); }}
				>
					{task.text}
				</span>
			{/if}

			<!-- Metadata indicators -->
			<div class="task-meta">
				{#if task.isPushed && task.pushedFrom}
					<span class="meta-badge pushed-badge" title="Pushed from {task.pushedFrom}">↦</span>
				{/if}
				{#if task.notes}
					<button class="meta-badge note-badge" onclick={toggleNotes} title="View notes">✎</button>
				{:else if !isPast}
					<button class="meta-badge note-badge add" onclick={toggleNotes} title="Add note">+✎</button>
				{/if}
				{#if hasSubtasks}
					<button class="meta-badge subtask-badge" onclick={() => expanded = !expanded}>
						{completedSubtasks}/{subtasks.data?.length}
					</button>
				{/if}
			</div>
		</div>

		<!-- Actions -->
		<TaskActions
			taskId={task._id}
			isCompleted={task.isCompleted}
			{isPast}
			onToggle={toggleComplete}
			onPush={pushToNextDay}
			onDelete={deleteTask}
		/>
	</div>

	<!-- Notes panel -->
	{#if showNotes}
		<div class="notes-panel" transition:fly={{ y: -4, duration: 200 }}>
			<textarea
				class="notes-textarea"
				placeholder="Add a note…"
				bind:value={notesText}
				rows="2"
			></textarea>
			<div class="notes-actions">
				<button class="notes-save" onclick={saveNotes}>Save</button>
				<button class="notes-cancel" onclick={() => showNotes = false}>Cancel</button>
			</div>
		</div>
	{/if}

	<!-- Subtasks -->
	{#if expanded || hasSubtasks}
		<div class="subtasks-panel" class:collapsed={!expanded} transition:fly={{ y: -4, duration: 200 }}>
			{#if expanded}
				{#each subtasks.data ?? [] as subtask (subtask._id)}
					<SubtaskItem task={subtask} {isPast} />
				{/each}

				{#if !isPast}
					<div class="add-subtask">
						<input
							class="subtask-input"
							type="text"
							placeholder="Add subtask…"
							bind:value={newSubtaskText}
							onkeydown={handleSubtaskKeydown}
						/>
					</div>
				{/if}
			{/if}
		</div>
	{/if}
</div>

<style>
	.task-row {
		border-radius: var(--radius-md);
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.task-row:hover {
		background: var(--color-surface-1);
	}

	.task-row.past {
		opacity: 0.7;
	}

	.task-main {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.625rem 0.75rem;
		min-height: 40px;
	}

	/* ── Checkbox ── */
	.checkbox {
		flex-shrink: 0;
		width: 20px;
		height: 20px;
		border-radius: 5px;
		border: 1.5px solid var(--color-surface-3);
		background: transparent;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all var(--duration-fast) var(--ease-out-expo);
		padding: 0;
	}

	.checkbox:hover:not(:disabled) {
		border-color: var(--color-accent);
		background: var(--color-accent-subtle);
	}

	.checkbox.checked {
		border-color: var(--color-accent);
		background: var(--color-accent);
	}

	.checkbox:disabled {
		cursor: default;
		opacity: 0.6;
	}

	.check-svg {
		color: white;
		stroke-dasharray: 24;
		stroke-dashoffset: 0;
		animation: check-draw var(--duration-slow) var(--ease-out-expo);
	}

	.checkbox.animating {
		transform: scale(1.15);
	}

	/* ── Content ── */
	.task-content {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.task-text {
		font-family: var(--font-body);
		font-size: 0.9375rem;
		color: var(--color-ink-primary);
		cursor: default;
		position: relative;
		transition: color var(--duration-normal) var(--ease-out-expo);
		line-height: 1.4;
	}

	.task-text.struck {
		color: var(--color-ink-ghost);
	}

	.task-text.struck::after {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		height: 1.5px;
		background: var(--color-ink-ghost);
		animation: strike var(--duration-slow) var(--ease-out-expo) forwards;
	}

	.edit-input {
		font-family: var(--font-body);
		font-size: 0.9375rem;
		width: 100%;
		padding: 0.125rem 0.375rem;
		border: 1px solid var(--color-accent);
		border-radius: var(--radius-sm);
		background: var(--color-surface-0);
		color: var(--color-ink-primary);
		outline: none;
	}

	/* ── Meta badges ── */
	.task-meta {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		flex-shrink: 0;
	}

	.meta-badge {
		font-family: var(--font-body);
		font-size: 0.6875rem;
		font-weight: 500;
		padding: 0.125rem 0.375rem;
		border-radius: var(--radius-full);
		border: none;
		background: var(--color-surface-2);
		color: var(--color-ink-muted);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
		line-height: 1;
	}

	.meta-badge:hover {
		background: var(--color-surface-3);
		color: var(--color-ink-secondary);
	}

	.pushed-badge {
		cursor: default;
		color: var(--color-accent);
		background: var(--color-accent-subtle);
	}

	.note-badge.add {
		opacity: 0;
		transition: opacity var(--duration-fast) var(--ease-out-expo);
	}

	.task-row:hover .note-badge.add {
		opacity: 1;
	}

	/* ── Notes panel ── */
	.notes-panel {
		padding: 0 0.75rem 0.75rem 3rem;
	}

	.notes-textarea {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		width: 100%;
		padding: 0.5rem;
		border: 1px solid var(--color-surface-3);
		border-radius: var(--radius-sm);
		background: var(--color-surface-0);
		color: var(--color-ink-secondary);
		outline: none;
		resize: vertical;
		min-height: 48px;
		transition: border-color var(--duration-fast) var(--ease-out-expo);
	}

	.notes-textarea:focus {
		border-color: var(--color-accent);
	}

	.notes-actions {
		display: flex;
		gap: 0.375rem;
		margin-top: 0.375rem;
	}

	.notes-save,
	.notes-cancel {
		font-family: var(--font-body);
		font-size: 0.75rem;
		font-weight: 500;
		padding: 0.25rem 0.75rem;
		border-radius: var(--radius-sm);
		border: none;
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.notes-save {
		background: var(--color-accent);
		color: white;
	}

	.notes-save:hover {
		background: var(--color-accent-light);
	}

	.notes-cancel {
		background: var(--color-surface-2);
		color: var(--color-ink-muted);
	}

	.notes-cancel:hover {
		background: var(--color-surface-3);
	}

	/* ── Subtasks ── */
	.subtasks-panel {
		padding: 0 0.75rem 0.5rem 2.5rem;
	}

	.subtasks-panel.collapsed {
		display: none;
	}

	.add-subtask {
		margin-top: 0.25rem;
	}

	.subtask-input {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		width: 100%;
		padding: 0.375rem 0.5rem;
		border: none;
		border-bottom: 1px dashed var(--color-surface-3);
		background: transparent;
		color: var(--color-ink-secondary);
		outline: none;
		transition: border-color var(--duration-fast) var(--ease-out-expo);
	}

	.subtask-input:focus {
		border-color: var(--color-accent);
	}

	.subtask-input::placeholder {
		color: var(--color-ink-ghost);
	}

	/* ── Completed row styling ── */
	.task-row.completed .task-main {
		opacity: 0.65;
	}

	.task-row.pushed .pushed-badge {
		animation: fade-in var(--duration-normal) var(--ease-out-expo);
	}
</style>
