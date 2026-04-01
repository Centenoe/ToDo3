<script lang="ts">
	import { fly, fade } from 'svelte/transition';
	import type { Toast } from '$lib/stores/toast.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';

	let { toast }: { toast: Toast } = $props();

	const typeIcons: Record<string, string> = {
		info: '○',
		success: '✓',
		warning: '⚠',
		error: '✕',
		debug: '⚙',
	};
</script>

<div
	class="toast-item toast-{toast.type}"
	in:fly={{ y: 16, duration: 300 }}
	out:fade={{ duration: 200 }}
>
	<span class="toast-icon">{typeIcons[toast.type]}</span>
	<span class="toast-message">{toast.message}</span>
	<button
		class="toast-close"
		onclick={() => toastStore.remove(toast.id)}
		aria-label="Dismiss"
	>
		×
	</button>
</div>

<style>
	.toast-item {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		padding: 0.625rem 1rem;
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-md);
		font-family: var(--font-body);
		font-size: 0.8125rem;
		max-width: 360px;
		pointer-events: all;
		border: 1px solid;
	}

	/* ── Success: green ── */
	.toast-success {
		background: var(--color-success-subtle);
		border-color: var(--color-success);
		color: var(--color-success);
	}

	/* ── Warning: yellow/amber (not logged in) ── */
	.toast-warning {
		background: var(--color-warning-subtle);
		border-color: var(--color-warning);
		color: var(--color-warning);
	}

	/* ── Error: red (protected page access) ── */
	.toast-error {
		background: var(--color-danger-subtle);
		border-color: var(--color-danger);
		color: var(--color-danger);
	}

	/* ── Info ── */
	.toast-info {
		background: var(--color-surface-1);
		border-color: var(--color-ink-ghost);
		color: var(--color-ink-secondary);
	}

	/* ── Debug ── */
	.toast-debug {
		background: var(--color-surface-1);
		border-color: var(--color-surface-3);
		color: var(--color-ink-muted);
	}

	.toast-icon {
		font-size: 0.875rem;
		flex-shrink: 0;
		width: 1.125rem;
		text-align: center;
	}

	.toast-message {
		flex: 1;
		line-height: 1.4;
	}

	.toast-close {
		flex-shrink: 0;
		background: none;
		border: none;
		color: inherit;
		opacity: 0.5;
		cursor: pointer;
		font-size: 1rem;
		padding: 0;
		line-height: 1;
		transition: opacity var(--duration-fast) ease;
	}

	.toast-close:hover {
		opacity: 1;
	}
</style>
