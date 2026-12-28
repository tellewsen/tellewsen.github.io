import { findCycle, lcm } from './cycles.ts';

/**
 * A perfect riffle shuffle of an even number of cards: cut the deck in half
 * and interleave the halves. The card at position i moves to position
 * `shuffle[i]`. An out-shuffle keeps the top card on top; an in-shuffle
 * puts it second.
 */
export function riffle(cards: number, inShuffle = false): number[] {
	const half = cards / 2;
	return Array.from({ length: cards }, (_, i) =>
		i < half ? 2 * i + (inShuffle ? 1 : 0) : 2 * (i - half) + (inShuffle ? 0 : 1)
	);
}

/** The deck after one shuffle. */
export function apply<T>(deck: T[], shuffle: number[]): T[] {
	const result = new Array<T>(deck.length);
	deck.forEach((card, i) => (result[shuffle[i]] = card));
	return result;
}

/** The loops of positions that cards travel round, each as the positions in order. */
export function loops(shuffle: number[]): number[][] {
	const visited = new Set<number>();
	const result: number[][] = [];
	for (let start = 0; start < shuffle.length; start++) {
		if (visited.has(start)) continue;
		const { length } = findCycle(start, (position) => shuffle[position]);
		const loop = [start];
		while (loop.length < length) loop.push(shuffle[loop.at(-1)!]);
		loop.forEach((position) => visited.add(position));
		result.push(loop);
	}
	return result;
}

/** How many times the shuffle must be repeated to put the deck back in order. */
export function shufflesToRestore(shuffle: number[]): bigint {
	return lcm(...loops(shuffle).map((loop) => BigInt(loop.length)));
}
