<script lang="ts">
	let { taskId, isCompleted, isPast = false, onToggle, onPush, onDelete }: {
		taskId: string;
		isCompleted: boolean;
		isPast?: boolean;
		onToggle: () => void;
		onPush: () => void;
		onDelete: () => void;
	} = $props();
</script>

{#if !isPast}
	<div class="actions">
		<button
			class="action-btn push"
			onclick={onPush}
			title="Push to tomorrow"
			aria-label="Push task to tomorrow"
		>
			<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
				<polyline points="9 18 15 12 9 6"/>
			</svg>
		</button>
		<button
			class="action-btn delete"
			onclick={onDelete}
			title="Delete task"
			aria-label="Delete task"
		>
			<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
				<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
			</svg>
		</button>
	</div>
{/if}

<style>
	.actions {
		display: flex;
		gap: 2px;
		opacity: 0;
		transition: opacity var(--duration-fast) var(--ease-out-expo);
	}

	:global(.task-row:hover) .actions,
	:global(.task-row:focus-within) .actions {
		opacity: 1;
	}

	.action-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 26px;
		height: 26px;
		border-radius: var(--radius-sm);
		border: none;
		background: transparent;
		color: var(--color-ink-ghost);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.action-btn:hover {
		background: var(--color-surface-2);
		color: var(--color-ink-secondary);
	}

	.action-btn.delete:hover {
		background: var(--color-danger-subtle);
		color: var(--color-danger);
	}

	.action-btn:focus-visible {
		outline: none;
		box-shadow: var(--shadow-focus);
	}
</style>
