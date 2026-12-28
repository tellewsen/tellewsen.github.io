/** How many items are in each state. */
export type Counts<S> = Map<S, bigint>;

/** Sorts a list of items into buckets, one per state. */
export function tally<S>(items: Iterable<S>): Counts<S> {
	const counts: Counts<S> = new Map();
	for (const item of items) add(counts, item, 1n);
	return counts;
}

/**
 * One generation: every item in state `s` is replaced by the items `next(s)`.
 * The work is one call to `next` per state, however many items there are.
 */
export function step<S>(counts: Counts<S>, next: (state: S) => Iterable<S>): Counts<S> {
	const result: Counts<S> = new Map();
	for (const [state, n] of counts) {
		for (const child of next(state)) add(result, child, n);
	}
	return result;
}

/** The buckets after a number of generations, starting from a list of items. */
export function evolve<S>(
	items: Iterable<S>,
	next: (state: S) => Iterable<S>,
	generations: number
): Counts<S> {
	let counts = tally(items);
	for (let i = 0; i < generations; i++) counts = step(counts, next);
	return counts;
}

/** The number of items across all buckets. */
export function total<S>(counts: Counts<S>): bigint {
	let sum = 0n;
	for (const n of counts.values()) sum += n;
	return sum;
}

function add<S>(counts: Counts<S>, state: S, n: bigint): void {
	counts.set(state, (counts.get(state) ?? 0n) + n);
}
