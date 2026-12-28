/** A binary heap: `pop` always returns the entry with the lowest priority. */
export class MinHeap<T> {
	#entries: { priority: number; value: T }[] = [];

	get size(): number {
		return this.#entries.length;
	}

	push(priority: number, value: T): void {
		const entries = this.#entries;
		entries.push({ priority, value });
		// Swap the new entry up while it beats its parent.
		let i = entries.length - 1;
		while (i > 0) {
			const parent = (i - 1) >> 1;
			if (entries[parent].priority <= entries[i].priority) break;
			[entries[parent], entries[i]] = [entries[i], entries[parent]];
			i = parent;
		}
	}

	pop(): T | undefined {
		const entries = this.#entries;
		const top = entries[0];
		const last = entries.pop();
		if (entries.length && last) {
			entries[0] = last;
			// Swap the moved entry down while a child beats it.
			let i = 0;
			for (;;) {
				const left = 2 * i + 1;
				const right = left + 1;
				let best = i;
				if (left < entries.length && entries[left].priority < entries[best].priority) best = left;
				if (right < entries.length && entries[right].priority < entries[best].priority)
					best = right;
				if (best === i) break;
				[entries[best], entries[i]] = [entries[i], entries[best]];
				i = best;
			}
		}
		return top?.value;
	}
}

export interface Route<N> {
	cost: number;
	/** The nodes from start to goal, both included. */
	path: N[];
}

/**
 * Dijkstra's algorithm: the cheapest route from `start` to `goal`, or null
 * when there is none. `edges` lists where one step leads and what it costs,
 * which must not be negative. `key` turns a node into something a Map
 * compares by value.
 */
export function cheapestRoute<N>(
	start: N,
	goal: N,
	edges: (node: N) => Iterable<[next: N, cost: number]>,
	key: (node: N) => unknown = (node) => node
): Route<N> | null {
	const best = new Map<unknown, number>([[key(start), 0]]);
	const cameFrom = new Map<unknown, N>();
	const queue = new MinHeap<{ node: N; cost: number }>();
	queue.push(0, { node: start, cost: 0 });

	while (queue.size) {
		const { node, cost } = queue.pop()!;
		// A cheaper way here was found after this entry was queued.
		if (cost > best.get(key(node))!) continue;
		if (key(node) === key(goal)) {
			const path = [node];
			while (cameFrom.has(key(path[0]))) path.unshift(cameFrom.get(key(path[0]))!);
			return { cost, path };
		}
		for (const [next, step] of edges(node)) {
			const total = cost + step;
			if (total >= (best.get(key(next)) ?? Infinity)) continue;
			best.set(key(next), total);
			cameFrom.set(key(next), node);
			queue.push(total, { node: next, cost: total });
		}
	}
	return null;
}
