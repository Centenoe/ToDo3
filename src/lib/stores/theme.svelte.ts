import { browser } from '$app/environment';

type Theme = 'light' | 'dark';

class ThemeStore {
	current: Theme = $state('light');

	constructor() {
		if (browser) {
			const saved = localStorage.getItem('todo3-theme') as Theme | null;
			if (saved === 'light' || saved === 'dark') {
				this.current = saved;
			} else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
				this.current = 'dark';
			}
			this.apply();
		}
	}

	toggle() {
		this.current = this.current === 'light' ? 'dark' : 'light';
		this.apply();
	}

	private apply() {
		if (!browser) return;
		document.documentElement.setAttribute('data-theme', this.current);
		localStorage.setItem('todo3-theme', this.current);
	}
}

export const themeStore = new ThemeStore();
