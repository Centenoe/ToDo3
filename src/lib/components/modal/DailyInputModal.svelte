<script lang="ts">
	import { useConvexClient } from 'convex-svelte';
	import { api } from '$convex/_generated/api.js';
	import { fly, fade } from 'svelte/transition';

	let { profileId, date, onDone }: {
		profileId: string;
		date: string;
		onDone: () => void;
	} = $props();

	const client = useConvexClient();

	const quotes = [
		{ text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
		{ text: 'It is not enough to be busy. The question is: what are we busy about?', author: 'Thoreau' },
		{ text: 'Do the hard jobs first. The easy jobs will take care of themselves.', author: 'Dale Carnegie' },
		{ text: 'A year from now you may wish you had started today.', author: 'Karen Lamb' },
		{ text: 'Start where you are. Use what you have. Do what you can.', author: 'Arthur Ashe' },
		{ text: 'Small daily improvements are the key to staggering long-term results.', author: '' },
		{ text: 'Focus on being productive instead of busy.', author: 'Tim Ferriss' },
		{ text: 'What you do today can improve all your tomorrows.', author: 'Ralph Marston' },
	];

	const quote = quotes[Math.floor(Math.random() * quotes.length)];

	let tasks = $state(['', '', '']);
	let submitting = $state(false);

	const filledTasks = $derived(tasks.filter(t => t.trim().length > 0));
	const canSubmit = $derived(filledTasks.length >= 3 && !submitting);

	function handleInput(index: number, e: Event) {
		const target = e.target as HTMLInputElement;
		tasks[index] = target.value;

		// Auto-add row when typing in last input
		if (index === tasks.length - 1 && target.value.trim().length > 0) {
			tasks = [...tasks, ''];
		}
	}

	function handleKeydown(index: number, e: KeyboardEvent) {
		if (e.key === 'Enter') {
			e.preventDefault();
			// Focus next input
			const nextInput = document.querySelector(
				`[data-task-index="${index + 1}"]`
			) as HTMLInputElement | null;
			if (nextInput) {
				nextInput.focus();
			} else if (canSubmit) {
				submit();
			}
		}

		// Backspace on empty input removes it (keep minimum 3)
		if (e.key === 'Backspace' && tasks[index] === '' && tasks.length > 3 && index > 0) {
			e.preventDefault();
			tasks = tasks.filter((_, i) => i !== index);
			// Focus previous input
			setTimeout(() => {
				const prev = document.querySelector(
					`[data-task-index="${index - 1}"]`
				) as HTMLInputElement | null;
				prev?.focus();
			}, 0);
		}
	}

	async function submit() {
		if (!canSubmit) return;
		submitting = true;
		try {
			await client.mutation(api.tasks.createBatch, {
				profileId: profileId as any,
				tasks: filledTasks.map(t => t.trim()),
				date,
			});
			await client.mutation(api.dailyLogs.logAppOpened, {
				profileId: profileId as any,
				date,
			});
			onDone();
		} catch {
			submitting = false;
		}
	}

	function skip() {
		// Log the open without tasks
		client.mutation(api.dailyLogs.logAppOpened, {
			profileId: profileId as any,
			date,
		});
		onDone();
	}
</script>

<div class="overlay" transition:fade={{ duration: 200 }}>
	<div class="modal" transition:fly={{ y: 40, duration: 400, delay: 100 }}>
		<!-- Quote -->
		<div class="quote-section">
			<blockquote class="quote-text">"{quote.text}"</blockquote>
			{#if quote.author}
				<cite class="quote-author">— {quote.author}</cite>
			{/if}
		</div>

		<!-- Divider -->
		<div class="divider"></div>

		<!-- Prompt -->
		<h2 class="prompt">What are your 3 tasks for today?</h2>
		<p class="prompt-hint">Write at least three. Press Enter to move to the next.</p>

		<!-- Task inputs -->
		<div class="task-inputs">
			{#each tasks as task, i (i)}
				<div
					class="input-row"
					transition:fly={{ y: 12, duration: 200, delay: i * 30 }}
				>
					<span class="input-number">{i + 1}</span>
					<input
						data-task-index={i}
						type="text"
						class="task-input"
						placeholder={i < 3 ? 'Required' : 'Optional'}
						value={task}
						oninput={(e) => handleInput(i, e)}
						onkeydown={(e) => handleKeydown(i, e)}
						disabled={submitting}
					/>
					{#if task.trim().length > 0}
						<span class="check-mark" transition:fade={{ duration: 150 }}>✓</span>
					{/if}
				</div>
			{/each}
		</div>

		<!-- Actions -->
		<div class="actions">
			<button
				class="submit-btn"
				disabled={!canSubmit}
				onclick={submit}
			>
				{#if submitting}
					Starting…
				{:else}
					Start your day
				{/if}
			</button>
			<button class="skip-btn" onclick={skip} disabled={submitting}>
				Skip for now
			</button>
		</div>

		<!-- Filled counter -->
		<div class="counter">
			<span class="counter-num" class:enough={filledTasks.length >= 3}>
				{filledTasks.length}
			</span>
			<span class="counter-label">/ 3 minimum</span>
		</div>
	</div>
</div>

<style>
	.overlay {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: flex;
		align-items: center;
		justify-content: center;
		background: color-mix(in srgb, var(--color-surface-0) 95%, transparent);
		backdrop-filter: blur(8px);
		padding: 1.5rem;
	}

	.modal {
		width: 100%;
		max-width: 480px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.5rem;
	}

	/* ── Quote ── */
	.quote-section {
		text-align: center;
		max-width: 380px;
	}

	.quote-text {
		font-family: var(--font-display);
		font-size: 1.25rem;
		font-style: italic;
		line-height: 1.6;
		color: var(--color-ink-primary);
		margin: 0;
		letter-spacing: -0.01em;
	}

	.quote-author {
		display: block;
		margin-top: 0.5rem;
		font-family: var(--font-body);
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--color-ink-ghost);
		font-style: normal;
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}

	.divider {
		width: 2rem;
		height: 1px;
		background: var(--color-surface-3);
	}

	/* ── Prompt ── */
	.prompt {
		font-family: var(--font-display);
		font-size: 1.625rem;
		text-align: center;
		color: var(--color-ink-primary);
		margin: 0;
		letter-spacing: -0.02em;
	}

	.prompt-hint {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		color: var(--color-ink-ghost);
		text-align: center;
		margin: -0.75rem 0 0;
	}

	/* ── Inputs ── */
	.task-inputs {
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.input-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.625rem 0.75rem;
		border-radius: var(--radius-md);
		background: var(--color-surface-1);
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.input-row:focus-within {
		background: var(--color-surface-0);
		box-shadow: 0 0 0 1.5px var(--color-surface-3);
	}

	.input-number {
		font-family: var(--font-body);
		font-size: 0.6875rem;
		font-weight: 700;
		color: var(--color-ink-ghost);
		width: 1.25rem;
		text-align: center;
		flex-shrink: 0;
	}

	.task-input {
		flex: 1;
		font-family: var(--font-body);
		font-size: 0.9375rem;
		padding: 0;
		border: none;
		background: transparent;
		color: var(--color-ink-primary);
		outline: none;
	}

	.task-input::placeholder {
		color: var(--color-ink-ghost);
		font-size: 0.8125rem;
	}

	.check-mark {
		font-size: 0.75rem;
		color: var(--color-accent);
		flex-shrink: 0;
	}

	/* ── Actions ── */
	.actions {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		margin-top: 0.5rem;
	}

	.submit-btn {
		width: 100%;
		padding: 0.875rem 2rem;
		font-family: var(--font-body);
		font-size: 0.9375rem;
		font-weight: 600;
		background: var(--color-ink-primary);
		color: var(--color-surface-0);
		border: none;
		border-radius: var(--radius-md);
		cursor: pointer;
		transition: all var(--duration-normal) var(--ease-out-expo);
	}

	.submit-btn:hover:not(:disabled) {
		transform: translateY(-1px);
		box-shadow: 0 4px 16px rgba(26, 26, 26, 0.15);
	}

	.submit-btn:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}

	.skip-btn {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		color: var(--color-ink-ghost);
		background: none;
		border: none;
		cursor: pointer;
		padding: 0.375rem;
		transition: color var(--duration-fast);
	}

	.skip-btn:hover:not(:disabled) {
		color: var(--color-ink-muted);
	}

	/* ── Counter ── */
	.counter {
		display: flex;
		align-items: baseline;
		gap: 0.25rem;
		margin-top: 0.25rem;
	}

	.counter-num {
		font-family: var(--font-body);
		font-size: 0.875rem;
		font-weight: 700;
		color: var(--color-ink-ghost);
		transition: color var(--duration-fast);
	}

	.counter-num.enough {
		color: var(--color-accent);
	}

	.counter-label {
		font-family: var(--font-body);
		font-size: 0.6875rem;
		color: var(--color-ink-ghost);
	}
</style>
