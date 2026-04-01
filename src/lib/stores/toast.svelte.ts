type ToastType = 'info' | 'success' | 'warning' | 'error' | 'debug';

interface Toast {
	id: string;
	message: string;
	type: ToastType;
	duration: number;
}

class ToastStore {
	toasts: Toast[] = $state([]);

	add(message: string, type: ToastType = 'info', duration = 3000) {
		const id = crypto.randomUUID();
		const toast: Toast = { id, message, type, duration };
		this.toasts = [...this.toasts, toast];

		if (duration > 0) {
			setTimeout(() => this.remove(id), duration);
		}

		return id;
	}

	remove(id: string) {
		this.toasts = this.toasts.filter((t) => t.id !== id);
	}

	info(message: string, duration?: number) {
		return this.add(message, 'info', duration);
	}

	success(message: string, duration?: number) {
		return this.add(message, 'success', duration);
	}

	warning(message: string, duration?: number) {
		return this.add(message, 'warning', duration ?? 4000);
	}

	error(message: string, duration?: number) {
		return this.add(message, 'error', duration ?? 5000);
	}

	debug(message: string, duration?: number) {
		return this.add(message, 'debug', duration ?? 2000);
	}
}

export const toastStore = new ToastStore();
export type { Toast, ToastType };
