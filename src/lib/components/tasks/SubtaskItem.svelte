<script lang="ts">
	import { useConvexClient } from 'convex-svelte';
	import { api } from '$convex/_generated/api.js';
	import { fly } from 'svelte/transition';

	let { task, isPast = false }: {
		task: any;
		isPast?: boolean;
	} = $props();

	const client = useConvexClient();
	let completing = $state(false);

	async function toggleComplete() {
		if (isPast) return;
		completing = true;
		try {
			await client.mutation(api.tasks.toggleComplete, { taskId: task._id });
		} finally {
			setTimeout(() => { completing = false; }, 400);
		}
	}

	async function deleteSubtask() {
		await client.mutation(api.tasks.remove, { taskId: task._id });
	}
</script>

<div
	class="subtask-row"
	class:completed={task.isCompleted}
	transition:fly={{ y: 6, duration: 200 }}
>
	<button
		class="checkbox-sm"
		class:checked={task.isCompleted}
		class:animating={completing}
		onclick={toggleComplete}
		disabled={isPast}
		aria-label={task.isCompleted ? 'Mark subtask incomplete' : 'Mark subtask complete'}
	>
		{#if task.isCompleted}
			<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
				<polyline points="20 6 9 17 4 12"/>
			</svg>
		{/if}
	</button>

	<span
		class="subtask-text"
		class:struck={task.isCompleted}
	>
		{task.text}
	</span>

	{#if !isPast}
		<button
			class="delete-btn"
			onclick={deleteSubtask}
			title="Delete subtask"
			aria-label="Delete subtask"
		>
			<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
				<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
			</svg>
		</button>
	{/if}
</div>

<style>
	.subtask-row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.25rem 0.375rem;
		border-radius: var(--radius-sm);
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.subtask-row:hover {
		background: var(--color-surface-1);
	}

	.subtask-row.completed {
		opacity: 0.55;
	}

	.checkbox-sm {
		flex-shrink: 0;
		width: 16px;
		height: 16px;
		border-radius: 4px;
		border: 1.5px solid var(--color-surface-3);
		background: transparent;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all var(--duration-fast) var(--ease-out-expo);
		padding: 0;
	}

	.checkbox-sm:hover:not(:disabled) {
		border-color: var(--color-accent);
	}

	.checkbox-sm.checked {
		border-color: var(--color-accent);
		background: var(--color-accent);
	}

	.checkbox-sm.checked svg {
		color: white;
	}

	.checkbox-sm:disabled {
		cursor: default;
		opacity: 0.6;
	}

	.checkbox-sm.animating {
		transform: scale(1.15);
	}

	.subtask-text {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		color: var(--color-ink-secondary);
		flex: 1;
		min-width: 0;
		position: relative;
		transition: color var(--duration-normal) var(--ease-out-expo);
	}

	.subtask-text.struck {
		color: var(--color-ink-ghost);
	}

	.subtask-text.struck::after {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		height: 1px;
		background: var(--color-ink-ghost);
		animation: strike var(--duration-slow) var(--ease-out-expo) forwards;
	}

	.delete-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 20px;
		height: 20px;
		border-radius: var(--radius-sm);
		border: none;
		background: transparent;
		color: var(--color-ink-ghost);
		cursor: pointer;
		opacity: 0;
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.subtask-row:hover .delete-btn {
		opacity: 1;
	}

	.delete-btn:hover {
		background: var(--color-danger-subtle);
		color: var(--color-danger);
	}
</style>
