/** The whole numbers from `start` to `end`, both included. */
export type Range = [start: number, end: number];

/**
 * The same numbers as the fewest possible ranges, in order: ranges that
 * overlap or touch are joined.
 */
export function merge(ranges: Range[]): Range[] {
	const merged: Range[] = [];
	const sorted = ranges.filter(([start, end]) => start <= end).sort((a, b) => a[0] - b[0]);
	for (const [start, end] of sorted) {
		const last = merged.at(-1);
		// Sorted by start, so a range can only ever reach back into the last one.
		if (last && start <= last[1] + 1) last[1] = Math.max(last[1], end);
		else merged.push([start, end]);
	}
	return merged;
}

/** How many different numbers the ranges cover. */
export function size(ranges: Range[]): number {
	return merge(ranges).reduce((sum, [start, end]) => sum + end - start + 1, 0);
}

/** Whether `n` is in one of the merged ranges, by binary search. */
export function contains(merged: Range[], n: number): boolean {
	let low = 0;
	let high = merged.length - 1;
	while (low <= high) {
		const mid = (low + high) >> 1;
		const [start, end] = merged[mid];
		if (n < start) high = mid - 1;
		else if (n > end) low = mid + 1;
		else return true;
	}
	return false;
}
