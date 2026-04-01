<script lang="ts">
	import { useQuery, useConvexClient } from 'convex-svelte';
	import { api } from '$convex/_generated/api.js';
	import { toastStore } from '$lib/stores/toast.svelte';
	import ProfileScheduleEditor from '$lib/components/profile/ProfileScheduleEditor.svelte';

	const client = useConvexClient();
	const profiles = useQuery(api.profiles.list, () => ({}));

	// Local editing state
	let editingId: string | null = $state(null);
	let editName = $state('');
	let newProfileName = $state('');
	let addingProfile = $state(false);

	function startEdit(id: string, name: string) {
		editingId = id;
		editName = name;
	}

	async function saveEdit(profileId: string) {
		if (!editName.trim()) return;
		try {
			await client.mutation(api.profiles.update, {
				profileId: profileId as any,
				name: editName.trim(),
			});
			editingId = null;
			toastStore.success('Profile renamed');
		} catch (e: any) {
			toastStore.error(e.message ?? 'Failed to rename');
		}
	}

	function cancelEdit() {
		editingId = null;
		editName = '';
	}

	async function toggleEnabled(profileId: string, currentlyEnabled: boolean) {
		try {
			await client.mutation(api.profiles.update, {
				profileId: profileId as any,
				isEnabled: !currentlyEnabled,
			});
		} catch (e: any) {
			toastStore.error(e.message ?? 'Failed to toggle');
		}
	}

	async function addProfile() {
		if (!newProfileName.trim()) return;
		try {
			await client.mutation(api.profiles.create, {
				name: newProfileName.trim(),
			});
			newProfileName = '';
			addingProfile = false;
			toastStore.success('Profile created');
		} catch (e: any) {
			toastStore.error(e.message ?? 'Failed to create profile');
		}
	}

	async function deleteProfile(profileId: string) {
		try {
			await client.mutation(api.profiles.remove, {
				profileId: profileId as any,
			});
			toastStore.success('Profile deleted');
		} catch (e: any) {
			toastStore.error(e.message ?? 'Cannot delete last profile');
		}
	}

	function handleEditKeydown(e: KeyboardEvent, profileId: string) {
		if (e.key === 'Enter') saveEdit(profileId);
		if (e.key === 'Escape') cancelEdit();
	}

	function handleAddKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') addProfile();
		if (e.key === 'Escape') { addingProfile = false; newProfileName = ''; }
	}
</script>

<svelte:head>
	<title>ToDo3 — Settings</title>
</svelte:head>

<div class="settings animate-slide-up">
	<h1 class="font-[var(--font-display)] text-3xl tracking-tight mb-2">Settings</h1>
	<p class="text-sm text-[var(--color-ink-muted)] mb-8">
		Manage your profiles and scheduling preferences.
	</p>

	<!-- Profiles Section -->
	<section class="section">
		<div class="section-header">
			<h2 class="section-title">Profiles</h2>
			{#if !addingProfile}
				<button class="add-btn" onclick={() => { addingProfile = true; }}>
					<span class="add-icon">+</span> New profile
				</button>
			{/if}
		</div>

		{#if profiles.isLoading}
			<div class="skeleton-list">
				{#each [1, 2] as _}
					<div class="skeleton-card"></div>
				{/each}
			</div>
		{:else if profiles.data}
			<div class="profile-list">
				{#each profiles.data as profile (profile._id)}
					<div class="profile-card" class:disabled={!profile.isEnabled}>
						<div class="profile-header">
							<!-- Name (editable) -->
							<div class="profile-name-area">
								{#if editingId === profile._id}
									<!-- svelte-ignore a11y_autofocus -->
									<input
										class="name-input"
										type="text"
										bind:value={editName}
										onkeydown={(e) => handleEditKeydown(e, profile._id)}
										autofocus
									/>
									<button class="icon-btn save" onclick={() => saveEdit(profile._id)} title="Save">✓</button>
									<button class="icon-btn cancel" onclick={cancelEdit} title="Cancel">✕</button>
								{:else}
									<!-- svelte-ignore a11y_no_static_element_interactions -->
									<span
										class="profile-name"
										ondblclick={() => startEdit(profile._id, profile.name)}
									>
										{profile.name}
									</span>
									<button class="icon-btn edit" onclick={() => startEdit(profile._id, profile.name)} title="Rename">
										<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
									</button>
								{/if}
							</div>

							<!-- Actions -->
							<div class="profile-actions">
								<button
									class="toggle-btn-small"
									class:on={profile.isEnabled}
									onclick={() => toggleEnabled(profile._id, profile.isEnabled)}
									title={profile.isEnabled ? 'Disable' : 'Enable'}
									aria-pressed={profile.isEnabled}
								>
									<span class="toggle-knob-small"></span>
								</button>

								<button
									class="icon-btn danger"
									onclick={() => deleteProfile(profile._id)}
									disabled={profiles.data!.length <= 1}
									title={profiles.data!.length <= 1 ? 'Cannot delete last profile' : 'Delete profile'}
								>
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
								</button>
							</div>
						</div>

						<!-- Schedule Editor -->
						<div class="profile-schedule">
							<ProfileScheduleEditor
								profileId={profile._id}
								schedule={profile.schedule}
							/>
						</div>
					</div>
				{/each}

				<!-- Add new profile form -->
				{#if addingProfile}
					<div class="profile-card new-card animate-scale-in">
						<div class="add-form">						<!-- svelte-ignore a11y_autofocus -->							<input
								class="name-input full"
								type="text"
								placeholder="Profile name…"
								bind:value={newProfileName}
								onkeydown={handleAddKeydown}
								autofocus
							/>
							<div class="add-actions">
								<button class="save-btn small" onclick={addProfile} disabled={!newProfileName.trim()}>
									Create
								</button>
								<button class="cancel-btn" onclick={() => { addingProfile = false; newProfileName = ''; }}>
									Cancel
								</button>
							</div>
						</div>
					</div>
				{/if}
			</div>
		{/if}
	</section>
</div>

<style>
	.settings {
		max-width: 640px;
	}

	.section {
		margin-bottom: 2rem;
	}

	.section-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 1rem;
	}

	.section-title {
		font-family: var(--font-body);
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--color-ink-muted);
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}

	.add-btn {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		font-weight: 500;
		padding: 0.375rem 0.875rem;
		border-radius: var(--radius-full);
		border: 1px dashed var(--color-surface-3);
		background: transparent;
		color: var(--color-ink-muted);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}

	.add-btn:hover {
		border-color: var(--color-accent);
		color: var(--color-accent);
		background: var(--color-accent-subtle);
	}

	.add-icon {
		font-size: 1rem;
		line-height: 1;
	}

	.profile-list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.profile-card {
		padding: 1.25rem;
		background: var(--color-surface-1);
		border-radius: var(--radius-md);
		border: 1px solid var(--color-surface-2);
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.profile-card.disabled {
		opacity: 0.55;
	}

	.profile-card.new-card {
		border-style: dashed;
		border-color: var(--color-accent-light);
		background: var(--color-accent-subtle);
	}

	.profile-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 1rem;
	}

	.profile-name-area {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.profile-name {
		font-family: var(--font-body);
		font-size: 1rem;
		font-weight: 600;
		color: var(--color-ink-primary);
		cursor: default;
	}

	.name-input {
		font-family: var(--font-body);
		font-size: 1rem;
		font-weight: 600;
		padding: 0.25rem 0.5rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-accent);
		background: var(--color-surface-0);
		color: var(--color-ink-primary);
		outline: none;
		width: 160px;
	}

	.name-input.full {
		width: 100%;
	}

	.profile-actions {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.icon-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border-radius: var(--radius-sm);
		border: none;
		background: transparent;
		color: var(--color-ink-ghost);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.icon-btn:hover {
		background: var(--color-surface-2);
		color: var(--color-ink-secondary);
	}

	.icon-btn.save {
		color: var(--color-accent);
		font-weight: 700;
		font-size: 1rem;
	}

	.icon-btn.cancel {
		color: var(--color-ink-muted);
		font-size: 0.875rem;
	}

	.icon-btn.edit {
		opacity: 0;
		transition: opacity var(--duration-fast) var(--ease-out-expo);
	}

	.profile-name-area:hover .icon-btn.edit {
		opacity: 1;
	}

	.icon-btn.danger:hover {
		background: var(--color-danger-subtle);
		color: var(--color-danger);
	}

	.icon-btn:disabled {
		opacity: 0.3;
		cursor: not-allowed;
	}

	.icon-btn:disabled:hover {
		background: transparent;
		color: var(--color-ink-ghost);
	}

	/* Toggle (small version for settings) */
	.toggle-btn-small {
		position: relative;
		width: 34px;
		height: 18px;
		border-radius: var(--radius-full);
		border: 1px solid var(--color-surface-3);
		background: var(--color-surface-2);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
		padding: 0;
	}

	.toggle-btn-small.on {
		background: var(--color-accent);
		border-color: var(--color-accent);
	}

	.toggle-knob-small {
		position: absolute;
		top: 1.5px;
		left: 1.5px;
		width: 13px;
		height: 13px;
		border-radius: 50%;
		background: white;
		transition: transform var(--duration-fast) var(--ease-out-expo);
		box-shadow: var(--shadow-sm);
	}

	.toggle-btn-small.on .toggle-knob-small {
		transform: translateX(16px);
	}

	.profile-schedule {
		border-top: 1px solid var(--color-surface-2);
		padding-top: 1rem;
	}

	.add-form {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.add-actions {
		display: flex;
		gap: 0.5rem;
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
	}

	.save-btn:hover:not(:disabled) {
		background: var(--color-accent-light);
	}

	.save-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.save-btn.small {
		padding: 0.375rem 1rem;
	}

	.cancel-btn {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		font-weight: 500;
		padding: 0.375rem 1rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-surface-3);
		background: transparent;
		color: var(--color-ink-muted);
		cursor: pointer;
		transition: all var(--duration-fast) var(--ease-out-expo);
	}

	.cancel-btn:hover {
		border-color: var(--color-ink-ghost);
		color: var(--color-ink-secondary);
	}

	/* Skeleton loading */
	.skeleton-list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.skeleton-card {
		height: 120px;
		border-radius: var(--radius-md);
		background: linear-gradient(90deg, var(--color-surface-1) 25%, var(--color-surface-2) 50%, var(--color-surface-1) 75%);
		background-size: 200% 100%;
		animation: shimmer 1.5s infinite;
	}

	@keyframes shimmer {
		0% { background-position: 200% 0; }
		100% { background-position: -200% 0; }
	}
</style>
