/**
 * The sum of every run of `width` neighbouring values. Each sum is made from
 * the one before: add the value that enters, subtract the one that leaves.
 */
export function windowSums(values: number[], width: number): number[] {
	const sums: number[] = [];
	let sum = 0;
	values.forEach((value, i) => {
		sum += value;
		if (i >= width) sum -= values[i - width];
		if (i >= width - 1) sums.push(sum);
	});
	return sums;
}

/**
 * Where the first run of `width` items that are all different starts, or -1.
 * The window carries a tally of what is in it, updated at both ends.
 */
export function firstDistinctRun<T>(items: T[], width: number): number {
	const tally = new Map<T, number>();
	for (let i = 0; i < items.length; i++) {
		tally.set(items[i], (tally.get(items[i]) ?? 0) + 1);
		if (i >= width) {
			const leaving = items[i - width];
			const left = tally.get(leaving)! - 1;
			if (left) tally.set(leaving, left);
			else tally.delete(leaving);
		}
		if (i >= width - 1 && tally.size === width) return i - width + 1;
	}
	return -1;
}

/**
 * The first run of neighbouring values that adds up to `target`, as
 * [start, end) indexes, or null. Values must not be negative: the window
 * grows at the right while the sum is short and shrinks at the left while
 * it is over, so each end only ever moves forward.
 */
export function runWithSum(values: number[], target: number): [number, number] | null {
	let start = 0;
	let sum = 0;
	for (let end = 0; end < values.length; end++) {
		sum += values[end];
		while (sum > target && start < end) sum -= values[start++];
		if (sum === target) return [start, end + 1];
	}
	return null;
}
