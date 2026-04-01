import { Clerk } from '@clerk/clerk-js';
import { browser } from '$app/environment';

const CLERK_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

function loadClerkUI(publishableKey: string): Promise<void> {
	return new Promise((resolve, reject) => {
		const domain = atob(publishableKey.split('_')[2]).slice(0, -1);
		const script = document.createElement('script');
		script.src = `https://${domain}/npm/@clerk/ui@1/dist/ui.browser.js`;
		script.async = true;
		script.crossOrigin = 'anonymous';
		script.onload = () => resolve();
		script.onerror = () => reject(new Error('Failed to load @clerk/ui bundle'));
		document.head.appendChild(script);
	});
}

class AuthStore {
	clerk: InstanceType<typeof Clerk> | null = $state(null);
	user: any = $state(null);
	session: any = $state(null);
	isLoaded = $state(false);
	isSignedIn = $derived(this.user !== null && this.user !== undefined);

	async init() {
		if (!browser || this.clerk) return;

		if (!CLERK_KEY) {
			throw new Error('Add your VITE_CLERK_PUBLISHABLE_KEY to the .env file');
		}

		// Load the Clerk UI bundle before initializing
		await loadClerkUI(CLERK_KEY);

		const clerk = new Clerk(CLERK_KEY);
		await clerk.load({
			ui: { ClerkUI: (window as any).__internal_ClerkUICtor },
		});
		this.clerk = clerk;
		this.isLoaded = true;
		this.user = clerk.user ?? null;
		this.session = clerk.session ?? null;

		// Watch for auth state changes
		clerk.addListener((emission) => {
			this.user = emission.user ?? null;
			this.session = emission.session ?? null;
		});
	}

	/**
	 * Returns a token provider function for Convex auth.
	 * Must be called after init().
	 */
	getTokenProvider() {
		return async () => {
			if (!this.clerk?.session) return null;
			const token = await this.clerk.session.getToken({ template: 'convex' });
			return token;
		};
	}

	async signOut() {
		if (!this.clerk) return;
		await this.clerk.signOut();
	}

	mountSignIn(element: HTMLDivElement) {
		if (!this.clerk) return;
		this.clerk.mountSignIn(element, {
			fallbackRedirectUrl: '/',
			signUpFallbackRedirectUrl: '/',
		});
	}

	unmountSignIn(element: HTMLDivElement) {
		if (!this.clerk) return;
		this.clerk.unmountSignIn(element);
	}

	mountUserButton(element: HTMLDivElement) {
		if (!this.clerk) return;
		this.clerk.mountUserButton(element, {});
	}

	unmountUserButton(element: HTMLDivElement) {
		if (!this.clerk) return;
		this.clerk.unmountUserButton(element);
	}
}

export const authStore = new AuthStore();
