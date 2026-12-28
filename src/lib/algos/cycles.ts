export interface Cycle {
	/** Steps taken before the repeating part begins. */
	lead: number;
	/** Steps in the repeating part. */
	length: number;
}

/**
 * Follows start, next(start), next(next(start)), … until a state comes back.
 * `key` turns a state into something a Map compares by value, such as a string.
 */
export function findCycle<S>(
	start: S,
	next: (state: S) => S,
	key: (state: S) => unknown = (state) => state
): Cycle {
	const seenAt = new Map<unknown, number>();
	let state = start;
	for (let step = 0; ; step++) {
		const k = key(state);
		const first = seenAt.get(k);
		if (first !== undefined) return { lead: first, length: step - first };
		seenAt.set(k, step);
		state = next(state);
	}
}

/** The state after `steps` steps, without taking most of them. */
export function stateAfter<S>(
	start: S,
	next: (state: S) => S,
	steps: number,
	key?: (state: S) => unknown
): S {
	const { lead, length } = findCycle(start, next, key);
	const needed = steps < lead ? steps : lead + ((steps - lead) % length);
	let state = start;
	for (let step = 0; step < needed; step++) state = next(state);
	return state;
}

export function gcd(a: bigint, b: bigint): bigint {
	while (b) [a, b] = [b, a % b];
	return a;
}

/** The first moment that is a whole number of every period. */
export function lcm(...periods: bigint[]): bigint {
	return periods.reduce((all, period) => (all / gcd(all, period)) * period, 1n);
}
