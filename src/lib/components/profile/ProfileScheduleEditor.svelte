<script lang="ts">
	import { useConvexClient } from 'convex-svelte';
	import { api } from '$convex/_generated/api.js';

	interface Schedule {
		days: number[];
		startTime: string;
		endTime: string;
	}

	let { profileId, schedule = undefined, onUpdate }: {
		profileId: string;
		schedule?: Schedule | null;
		onUpdate?: () => void;
	} = $props();

	const client = useConvexClient();

	const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

	// Local state for editing
	let enabled = $state(false);
	let selectedDays = $state<number[]>([1, 2, 3, 4, 5]);
	let startTime = $state('09:00');
	let endTime = $state('17:00');
	let saving = $state(false);

	// Sync when schedule prop changes externally
	$effect(() => {
		enabled = !!schedule;
		selectedDays = schedule?.days ?? [1, 2, 3, 4, 5];
		startTime = schedule?.startTime ?? '09:00';
		endTime = schedule?.endTime ?? '17:00';
	});

	function toggleDay(day: number) {
		if (selectedDays.includes(day)) {
			selectedDays = selectedDays.filter((d) => d !== day);
		} else {
			selectedDays = [...selectedDays, day].sort();
		}
	}

	async function save() {
		saving = true;
		try {
			await client.mutation(api.profiles.update, {
				profileId: profileId as any,
				schedule: enabled
					? { days: selectedDays, startTime, endTime }
					: null,
			});
			onUpdate?.();
		} finally {
			saving = false;
		}
	}
</script>

<div class="schedule-editor">
	<label class="toggle-row">
		<span class="label-text">Auto-switch schedule</span>
		<button
			class="toggle-btn"
			class:on={enabled}
			onclick={() => { enabled = !enabled; }}
			aria-pressed={enabled}
			aria-label="Toggle auto-switch schedule"
		>
			<span class="toggle-knob"></span>
		</button>
	</label>

	{#if enabled}
		<div class="schedule-fields animate-slide-down">
			<!-- Day picker -->
			<div class="field-group">
				<span class="field-label">Active days</span>
				<div class="day-pills">
					{#each DAY_LABELS as label, i}
						<button
							class="day-pill"
							class:selected={selectedDays.includes(i)}
							onclick={() => toggleDay(i)}
						>
							{label}
						</button>
					{/each}
				</div>
			</div>

			<!-- Time range -->
			<div class="time-row">
				<div class="field-group">
					<label class="field-label" for="start-{profileId}">From</label>
					<input
						id="start-{profileId}"
						type="time"
						class="time-input"
						bind:value={startTime}
					/>
				</div>
				<span class="time-separator">—</span>
				<div class="field-group">
					<label class="field-label" for="end-{profileId}">To</label>
					<input
						id="end-{profileId}"
						type="time"
						class="time-input"
						bind:value={endTime}
					/>
				</div>
			</div>

			<button
				class="save-btn"
				onclick={save}
				disabled={saving || selectedDays.length === 0}
			>
				{saving ? 'Saving…' : 'Save schedule'}
			</button>
		</div>
	{/if}
</div>

<style>
	.schedule-editor {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.toggle-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		cursor: pointer;
	}

	.label-text {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		font-weight: 500;
		color: var(--color-ink-secondary);
	}

	.toggle-btn {
		position: relative;
		width: 40px;
		height: 22px;
		border-radius: var(--radius-full);
		border: 1px solid var(--color-surface-3);
		background: var(--color-surface-2);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
		padding: 0;
	}

	.toggle-btn.on {
		background: var(--color-accent);
		border-color: var(--color-accent);
	}

	.toggle-knob {
		position: absolute;
		top: 2px;
		left: 2px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: white;
		transition: transform var(--duration-fast) var(--ease-out-expo);
		box-shadow: var(--shadow-sm);
	}

	.toggle-btn.on .toggle-knob {
		transform: translateX(18px);
	}

	.schedule-fields {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding-left: 0.25rem;
	}

	.field-group {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.field-label {
		font-family: var(--font-body);
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--color-ink-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.day-pills {
		display: flex;
		gap: 0.25rem;
		flex-wrap: wrap;
	}

	.day-pill {
		font-family: var(--font-body);
		font-size: 0.75rem;
		font-weight: 500;
		padding: 0.25rem 0.625rem;
		border-radius: var(--radius-full);
		border: 1px solid var(--color-surface-3);
		background: var(--color-surface-0);
		color: var(--color-ink-muted);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.day-pill:hover {
		border-color: var(--color-accent-light);
		color: var(--color-ink-secondary);
	}

	.day-pill.selected {
		background: var(--color-accent-subtle);
		border-color: var(--color-accent);
		color: var(--color-accent);
		font-weight: 600;
	}

	.time-row {
		display: flex;
		align-items: flex-end;
		gap: 0.75rem;
	}

	.time-separator {
		color: var(--color-ink-ghost);
		padding-bottom: 0.5rem;
	}

	.time-input {
		font-family: var(--font-mono);
		font-size: 0.875rem;
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-surface-3);
		background: var(--color-surface-0);
		color: var(--color-ink-primary);
		outline: none;
		transition: border-color var(--duration-fast) var(--ease-out-expo);
	}

	.time-input:focus {
		border-color: var(--color-accent);
	}

	.save-btn {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		font-weight: 600;
		padding: 0.5rem 1.25rem;
		border-radius: var(--radius-sm);
		border: none;
		background: var(--color-accent);
		color: white;
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
		align-self: flex-start;
	}

	.save-btn:hover:not(:disabled) {
		background: var(--color-accent-light);
	}

	.save-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.save-btn:focus-visible {
		outline: none;
		box-shadow: var(--shadow-focus);
	}
</style>
