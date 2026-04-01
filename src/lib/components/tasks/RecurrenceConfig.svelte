<script lang="ts">
	let { mode = 'none', daysOfWeek = [], daysOfMonth = [], onchange }: {
		mode: 'none' | 'weekly' | 'monthly';
		daysOfWeek: number[];
		daysOfMonth: number[];
		onchange: (config: { mode: 'none' | 'weekly' | 'monthly'; daysOfWeek: number[]; daysOfMonth: number[] }) => void;
	} = $props();

	let localMode = $state<'none' | 'weekly' | 'monthly'>('none');
	let localDow = $state<number[]>([]);
	let localDom = $state<number[]>([]);

	$effect(() => {
		localMode = mode;
		localDow = [...daysOfWeek];
		localDom = [...daysOfMonth];
	});

	function emit() {
		onchange({ mode: localMode, daysOfWeek: localDow, daysOfMonth: localDom });
	}

	function setMode(m: typeof localMode) {
		localMode = m;
		emit();
	}

	function toggleDow(day: number) {
		if (localDow.includes(day)) {
			localDow = localDow.filter(d => d !== day);
		} else {
			localDow = [...localDow, day];
		}
		emit();
	}

	function toggleDom(day: number) {
		if (localDom.includes(day)) {
			localDom = localDom.filter(d => d !== day);
		} else {
			localDom = [...localDom, day];
		}
		emit();
	}

	const dowLabels = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
</script>

<div class="recurrence">
	<!-- Mode selector -->
	<div class="mode-row">
		{#each [['none', 'One-time'], ['weekly', 'Weekly'], ['monthly', 'Monthly']] as [value, label]}
			<button
				class="mode-btn"
				class:active={localMode === value}
				onclick={() => setMode(value as typeof localMode)}
			>
				{label}
			</button>
		{/each}
	</div>

	<!-- Weekly: Day of week pills -->
	{#if localMode === 'weekly'}
		<div class="dow-row">
			{#each dowLabels as label, i}
				<button
					class="dow-pill"
					class:selected={localDow.includes(i)}
					onclick={() => toggleDow(i)}
				>
					{label}
				</button>
			{/each}
		</div>
	{/if}

	<!-- Monthly: Day of month grid -->
	{#if localMode === 'monthly'}
		<div class="dom-grid">
			{#each Array.from({ length: 31 }, (_, i) => i + 1) as day}
				<button
					class="dom-btn"
					class:selected={localDom.includes(day)}
					onclick={() => toggleDom(day)}
				>
					{day}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.recurrence {
		display: flex;
		flex-direction: column;
		gap: 0.625rem;
	}

	/* Mode selector */
	.mode-row {
		display: flex;
		gap: 0.25rem;
		background: var(--color-surface-1);
		border-radius: var(--radius-full);
		padding: 2px;
	}

	.mode-btn {
		flex: 1;
		padding: 0.375rem 0.625rem;
		font-family: var(--font-body);
		font-size: 0.6875rem;
		font-weight: 600;
		color: var(--color-ink-ghost);
		background: none;
		border: none;
		border-radius: var(--radius-full);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.mode-btn.active {
		background: white;
		color: var(--color-ink-primary);
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
	}

	/* Day of week */
	.dow-row {
		display: flex;
		gap: 0.25rem;
	}

	.dow-pill {
		width: 32px;
		height: 32px;
		display: flex;
		align-items: center;
		justify-content: center;
		font-family: var(--font-body);
		font-size: 0.625rem;
		font-weight: 600;
		color: var(--color-ink-ghost);
		background: var(--color-surface-1);
		border: none;
		border-radius: var(--radius-full);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.dow-pill.selected {
		background: var(--color-ink-primary);
		color: var(--color-bg);
	}

	.dow-pill:hover:not(.selected) {
		background: var(--color-surface-2);
	}

	/* Day of month */
	.dom-grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 3px;
	}

	.dom-btn {
		aspect-ratio: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		font-family: var(--font-body);
		font-size: 0.625rem;
		font-weight: 600;
		color: var(--color-ink-ghost);
		background: var(--color-surface-1);
		border: none;
		border-radius: var(--radius-sm);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.dom-btn.selected {
		background: var(--color-ink-primary);
		color: var(--color-bg);
	}

	.dom-btn:hover:not(.selected) {
		background: var(--color-surface-2);
	}
</style>
