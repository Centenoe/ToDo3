<script lang="ts">
	import { useQuery } from 'convex-svelte';
	import { api } from '$convex/_generated/api.js';

	let { profileId }: { profileId?: string } = $props();

	let showAllProfiles = $state(false);

	$effect(() => {
		showAllProfiles = !profileId;
	});

	// Compute 52-week range
	const today = new Date();
	const endDate = today.toISOString().slice(0, 10);
	const startDate = (() => {
		const d = new Date(today);
		d.setDate(d.getDate() - 364);
		return d.toISOString().slice(0, 10);
	})();

	const queryProfileId = $derived(showAllProfiles ? undefined : profileId);

	const logs = useQuery(api.dailyLogs.getLogs, () => ({
		startDate,
		endDate,
		...(queryProfileId ? { profileId: queryProfileId as any } : {}),
	}));

	// Build log map
	const logMap = $derived(() => {
		const map = new Map<string, number>();
		if (!logs.data) return map;
		for (const log of logs.data) {
			const existing = map.get(log.date) ?? 0;
			map.set(log.date, existing + log.tasksCompleted);
		}
		return map;
	});

	// Build grid: 53 columns × 7 rows, starting from the Sunday of the start week
	const grid = $derived(() => {
		const map = logMap();
		const startD = new Date(startDate + 'T00:00:00');
		// Go back to Sunday of that week
		const dayOffset = startD.getDay();
		startD.setDate(startD.getDate() - dayOffset);

		const weeks: Array<Array<{ date: string; count: number; inRange: boolean }>> = [];
		let current = new Date(startD);

		for (let w = 0; w < 53; w++) {
			const week: typeof weeks[0] = [];
			for (let d = 0; d < 7; d++) {
				const dateStr = current.toISOString().slice(0, 10);
				const inRange = dateStr >= startDate && dateStr <= endDate;
				week.push({
					date: dateStr,
					count: map.get(dateStr) ?? 0,
					inRange,
				});
				current.setDate(current.getDate() + 1);
			}
			weeks.push(week);
		}
		return weeks;
	});

	// Month labels
	const monthLabels = $derived(() => {
		const labels: Array<{ label: string; col: number }> = [];
		const weeks = grid();
		let lastMonth = -1;
		for (let w = 0; w < weeks.length; w++) {
			// Use first day of week in range
			const day = weeks[w].find(d => d.inRange);
			if (!day) continue;
			const month = new Date(day.date + 'T00:00:00').getMonth();
			if (month !== lastMonth) {
				labels.push({
					label: new Date(day.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short' }),
					col: w,
				});
				lastMonth = month;
			}
		}
		return labels;
	});

	function getLevel(count: number): number {
		if (count === 0) return 0;
		if (count < 3) return 1;
		if (count < 5) return 2;
		return 3;
	}

	let hoveredDay = $state<{ date: string; count: number; x: number; y: number } | null>(null);

	function handleMouseEnter(day: { date: string; count: number }, e: MouseEvent) {
		const rect = (e.target as Element).getBoundingClientRect();
		hoveredDay = { ...day, x: rect.left + rect.width / 2, y: rect.top };
	}

	function handleMouseLeave() {
		hoveredDay = null;
	}

	const dayLabels = ['', 'Mon', '', 'Wed', '', 'Fri', ''];
	const cellSize = 11;
	const gap = 2;
	const leftPad = 28;
	const topPad = 16;
	const svgWidth = $derived(leftPad + grid().length * (cellSize + gap));
	const svgHeight = topPad + 7 * (cellSize + gap);
</script>

<div class="heatmap-container">
	{#if profileId}
		<div class="heatmap-header">
			<button
				class="toggle-btn"
				class:active={showAllProfiles}
				onclick={() => showAllProfiles = !showAllProfiles}
			>
				{showAllProfiles ? 'All profiles' : 'This profile'}
			</button>
		</div>
	{/if}

	<div class="heatmap-scroll">
		<svg width={svgWidth} height={svgHeight} class="heatmap-svg">
			<!-- Month labels -->
			{#each monthLabels() as { label, col }}
				<text
					x={leftPad + col * (cellSize + gap)}
					y={10}
					class="month-label"
				>{label}</text>
			{/each}

			<!-- Day labels -->
			{#each dayLabels as label, i}
				{#if label}
					<text
						x={0}
						y={topPad + i * (cellSize + gap) + cellSize - 1}
						class="day-label"
					>{label}</text>
				{/if}
			{/each}

			<!-- Cells -->
			{#each grid() as week, w}
				{#each week as day, d}
					{#if day.inRange}
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<rect
							x={leftPad + w * (cellSize + gap)}
							y={topPad + d * (cellSize + gap)}
							width={cellSize}
							height={cellSize}
							rx="2"
							class="cell level-{getLevel(day.count)}"
							onmouseenter={(e) => handleMouseEnter(day, e)}
							onmouseleave={handleMouseLeave}
						/>
					{/if}
				{/each}
			{/each}
		</svg>
	</div>

	<!-- Legend -->
	<div class="legend">
		<span class="legend-label">Less</span>
		{#each [0, 1, 2, 3] as level}
			<div class="legend-cell level-{level}"></div>
		{/each}
		<span class="legend-label">More</span>
	</div>

	<!-- Tooltip (portal-style) -->
	{#if hoveredDay}
		<div
			class="heatmap-tooltip"
			style="left: {hoveredDay.x}px; top: {hoveredDay.y - 8}px"
		>
			<strong>{hoveredDay.count}</strong> task{hoveredDay.count !== 1 ? 's' : ''} completed
			<br />
			<span class="tooltip-date">
				{new Date(hoveredDay.date + 'T00:00:00').toLocaleDateString('en-US', {
					weekday: 'short', month: 'short', day: 'numeric'
				})}
			</span>
		</div>
	{/if}
</div>

<style>
	.heatmap-container {
		position: relative;
	}

	.heatmap-header {
		display: flex;
		justify-content: flex-end;
		margin-bottom: 0.5rem;
	}

	.toggle-btn {
		font-family: var(--font-body);
		font-size: 0.6875rem;
		font-weight: 600;
		color: var(--color-ink-ghost);
		background: var(--color-surface-1);
		border: none;
		border-radius: var(--radius-full);
		padding: 0.25rem 0.625rem;
		cursor: pointer;
		transition: all var(--duration-fast);
	}

	.toggle-btn:hover,
	.toggle-btn.active {
		color: var(--color-ink-muted);
		background: var(--color-surface-2);
	}

	.heatmap-scroll {
		overflow-x: auto;
		padding-bottom: 0.5rem;
	}

	.heatmap-svg {
		display: block;
	}

	.month-label {
		font-family: var(--font-body);
		font-size: 9px;
		fill: var(--color-ink-ghost);
		font-weight: 500;
	}

	.day-label {
		font-family: var(--font-body);
		font-size: 8px;
		fill: var(--color-ink-ghost);
		font-weight: 500;
	}

	.cell {
		transition: opacity var(--duration-fast);
		cursor: pointer;
	}

	.cell:hover {
		opacity: 0.8;
	}

	.cell.level-0 { fill: var(--color-surface-2); }
	.cell.level-1 { fill: rgba(107, 127, 94, 0.25); }
	.cell.level-2 { fill: rgba(107, 127, 94, 0.55); }
	.cell.level-3 { fill: rgba(107, 127, 94, 0.9); }

	/* ── Legend ── */
	.legend {
		display: flex;
		align-items: center;
		gap: 3px;
		justify-content: flex-end;
		margin-top: 0.5rem;
	}

	.legend-label {
		font-family: var(--font-body);
		font-size: 0.5625rem;
		color: var(--color-ink-ghost);
		margin: 0 3px;
	}

	.legend-cell {
		width: 10px;
		height: 10px;
		border-radius: 2px;
	}

	.legend-cell.level-0 { background: var(--color-surface-2); }
	.legend-cell.level-1 { background: rgba(107, 127, 94, 0.25); }
	.legend-cell.level-2 { background: rgba(107, 127, 94, 0.55); }
	.legend-cell.level-3 { background: rgba(107, 127, 94, 0.9); }

	/* ── Tooltip ── */
	.heatmap-tooltip {
		position: fixed;
		transform: translate(-50%, -100%);
		background: var(--color-ink-primary);
		color: var(--color-bg);
		padding: 0.375rem 0.625rem;
		border-radius: var(--radius-sm);
		font-family: var(--font-body);
		font-size: 0.6875rem;
		line-height: 1.4;
		text-align: center;
		white-space: nowrap;
		z-index: 60;
		pointer-events: none;
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
	}

	.tooltip-date {
		opacity: 0.7;
		font-size: 0.625rem;
	}
</style>
