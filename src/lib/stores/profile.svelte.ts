// Id type from Convex — using string as stand-in since we import from Convex queries
type Id<T extends string> = string & { __tableName: T };

interface Profile {
	_id: Id<'profiles'>;
	name: string;
	isEnabled: boolean;
	order: number;
	schedule?: {
		days: number[];
		startTime: string;
		endTime: string;
	};
}

class ProfileStore {
	activeProfileId: Id<'profiles'> | null = $state(null);
	profiles: Profile[] = $state([]);
	manualOverride = $state(false);
	private _intervalId: ReturnType<typeof setInterval> | null = null;

	/**
	 * Set profiles from Convex query data.
	 */
	setProfiles(profiles: Profile[]) {
		this.profiles = profiles;

		// If no active profile set, or active profile no longer exists, auto-select
		if (!this.activeProfileId || !profiles.find((p) => p._id === this.activeProfileId)) {
			this.manualOverride = false;
			this.evaluateSchedule();
		}
	}

	/**
	 * Manually switch to a profile (disables auto-switch until next schedule boundary).
	 */
	switchTo(profileId: Id<'profiles'>) {
		this.activeProfileId = profileId;
		this.manualOverride = true;
	}

	/**
	 * Evaluate schedules and auto-switch if appropriate.
	 */
	evaluateSchedule() {
		if (this.manualOverride) return;

		const now = new Date();
		const currentDay = now.getDay(); // 0-6
		const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

		const enabledProfiles = this.profiles.filter((p) => p.isEnabled);

		// Find matching scheduled profile
		for (const profile of enabledProfiles) {
			if (!profile.schedule) continue;

			const { days, startTime, endTime } = profile.schedule;
			if (days.includes(currentDay) && currentTime >= startTime && currentTime <= endTime) {
				this.activeProfileId = profile._id;
				return;
			}
		}

		// No schedule matches — use first enabled profile
		if (enabledProfiles.length > 0 && !this.activeProfileId) {
			this.activeProfileId = enabledProfiles[0]._id;
		}
	}

	/**
	 * Start the auto-switch interval (checks every 60 seconds).
	 */
	startAutoSwitch() {
		this.stopAutoSwitch();
		this.evaluateSchedule();
		this._intervalId = setInterval(() => {
			if (!this.manualOverride) {
				this.evaluateSchedule();
			}
		}, 60_000);
	}

	/**
	 * Stop the auto-switch interval.
	 */
	stopAutoSwitch() {
		if (this._intervalId) {
			clearInterval(this._intervalId);
			this._intervalId = null;
		}
	}

	/**
	 * Get the currently active profile object.
	 */
	get activeProfile(): Profile | undefined {
		return this.profiles.find((p) => p._id === this.activeProfileId);
	}
}

export const profileStore = new ProfileStore();
