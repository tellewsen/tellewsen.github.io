/** Values to compare in turn: the first that differs decides. */
export type Key = (number | string)[];

/** Compares two keys the way a dictionary compares words: position by position. */
export function compareKeys(a: Key, b: Key): number {
	for (let i = 0; i < Math.min(a.length, b.length); i++) {
		if (a[i] < b[i]) return -1;
		if (a[i] > b[i]) return 1;
	}
	return a.length - b.length;
}

/**
 * A sorted copy, lowest key first. The key of each item is worked out once,
 * not on every comparison.
 */
export function sortBy<T>(items: T[], key: (item: T) => Key): T[] {
	return items
		.map((item) => ({ item, key: key(item) }))
		.sort((a, b) => compareKeys(a.key, b.key))
		.map(({ item }) => item);
}
