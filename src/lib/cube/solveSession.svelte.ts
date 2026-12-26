// Reactive state behind a "enter a position, solve it, step through the
// moves" page: the solver's lifecycle, the request in flight and the
// solution being shown.
import { onMount } from 'svelte';
import { applyMoves, type CubieCube } from './cubie';
import type { SolveOptions } from './solver';
import { createSolverClient, type SolverClient } from './solverClient';

export interface Solution {
	start: CubieCube;
	moves: number[];
}

export class SolveSession {
	/** The solver's tables are built and it can take requests. */
	ready = $state(false);
	solving = $state(false);
	solution = $state.raw<Solution | null>(null);
	/** How many of the solution's moves have been done. */
	step = $state(0);
	/** The position after `step` moves, or null without a solution. */
	readonly position = $derived(
		this.solution ? applyMoves(this.solution.start, this.solution.moves.slice(0, this.step)) : null
	);

	#client: SolverClient | null = null;
	#request = 0;

	/** Starts the solver. Returns the teardown. */
	connect(): () => void {
		let closed = false;
		void createSolverClient().then(async (client) => {
			if (closed) return client.destroy();
			this.#client = client;
			await client.ready;
			this.ready = true;
		});
		return () => {
			closed = true;
			this.#client?.destroy();
		};
	}

	/**
	 * Solves whichever candidate is quickest and shows that solution. The
	 * result is dropped if the position was edited meanwhile (see `cancel`).
	 */
	async solve(candidates: CubieCube[], options?: SolveOptions, budgetMs?: number): Promise<void> {
		if (!this.#client) return;
		this.solving = true;
		const request = ++this.#request;
		const { moves, index } = await this.#client.solve(candidates, options, budgetMs);
		if (request !== this.#request) return;
		this.solving = false;
		this.solution = { start: candidates[index], moves };
		this.step = 0;
	}

	/** Call on any edit: a solve in flight is for a position that no longer exists. */
	cancel() {
		this.#request++;
		this.solving = false;
	}

	/** Back to editing. */
	clear() {
		this.solution = null;
		this.step = 0;
	}
}

/** A session tied to the calling component: the solver starts on mount and stops on destroy. */
export function createSolveSession(): SolveSession {
	const session = new SolveSession();
	onMount(() => session.connect());
	return session;
}
