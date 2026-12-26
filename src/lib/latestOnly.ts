export interface LatestOnlyHandlers<T> {
	/** True while a computation is running, false once it has caught up. */
	busy(busy: boolean): void;
	/** The answer for the most recent request. Overtaken answers never arrive. */
	done(value: T): void;
	failed(error: unknown): void;
}

/**
 * Keeps an async answer in step with input that changes while it is being
 * computed, without ever running two computations at once.
 *
 * Call the returned function whenever the input changes. If a computation is
 * already running, its answer is dropped and `compute` runs again once it
 * finishes, however many requests arrived meanwhile.
 */
export function latestOnly<T>(
	compute: () => Promise<T>,
	handlers: LatestOnlyHandlers<T>
): () => Promise<void> {
	let running = false;
	let overtaken = false;

	return async function request() {
		if (running) {
			overtaken = true;
			return;
		}
		running = true;
		handlers.busy(true);
		try {
			do {
				overtaken = false;
				try {
					const value = await compute();
					if (!overtaken) handlers.done(value);
				} catch (error) {
					if (!overtaken) handlers.failed(error);
				}
			} while (overtaken);
		} finally {
			running = false;
			handlers.busy(false);
		}
	};
}
