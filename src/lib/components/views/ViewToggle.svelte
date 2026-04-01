<script lang="ts">
	let { view = 'list', onchange }: {
		view: 'list' | 'week';
		onchange: (view: 'list' | 'week') => void;
	} = $props();
</script>

<div class="toggle">
	<button
		class="toggle-option"
		class:active={view === 'list'}
		onclick={() => onchange('list')}
	>
		<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5">
			<line x1="1" y1="3" x2="13" y2="3" />
			<line x1="1" y1="7" x2="13" y2="7" />
			<line x1="1" y1="11" x2="9" y2="11" />
		</svg>
		List
	</button>
	<button
		class="toggle-option"
		class:active={view === 'week'}
		onclick={() => onchange('week')}
	>
		<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5">
			<rect x="1" y="1" width="4" height="4" rx="0.5" />
			<rect x="1" y="9" width="4" height="4" rx="0.5" />
			<rect x="9" y="1" width="4" height="4" rx="0.5" />
			<rect x="9" y="9" width="4" height="4" rx="0.5" />
		</svg>
		Week
	</button>
	<div
		class="slider"
		style="transform: translateX({view === 'list' ? 0 : 100}%)"
	></div>
</div>

<style>
	.toggle {
		display: inline-flex;
		position: relative;
		background: var(--color-surface-1);
		border-radius: var(--radius-full);
		padding: 3px;
		gap: 0;
	}

	.toggle-option {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.375rem 0.875rem;
		font-family: var(--font-body);
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--color-ink-ghost);
		background: none;
		border: none;
		border-radius: var(--radius-full);
		cursor: pointer;
		transition: color var(--duration-normal) var(--ease-out-expo);
		white-space: nowrap;
	}

	.toggle-option.active {
		color: var(--color-ink-primary);
	}

	.toggle-option:hover:not(.active) {
		color: var(--color-ink-muted);
	}

	.slider {
		position: absolute;
		top: 3px;
		left: 3px;
		width: calc(50% - 3px);
		height: calc(100% - 6px);
		background: white;
		border-radius: var(--radius-full);
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
		transition: transform var(--duration-normal) var(--ease-out-expo);
		pointer-events: none;
	}
</style>
