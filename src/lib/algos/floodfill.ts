export type Cell = readonly [row: number, col: number];

/** The cells above, below, left and right of a cell that are inside the grid. */
export function neighbours<T>(grid: T[][], [row, col]: Cell): Cell[] {
	const around: Cell[] = [
		[row - 1, col],
		[row + 1, col],
		[row, col - 1],
		[row, col + 1]
	];
	return around.filter(([r, c]) => r >= 0 && r < grid.length && c >= 0 && c < grid[r].length);
}

/**
 * Every cell that can be reached from `start` by stepping between
 * neighbouring cells that hold the same value as `start`.
 */
export function fill<T>(grid: T[][], start: Cell): Cell[] {
	const value = grid[start[0]][start[1]];
	const seen = new Set([String(start)]);
	const region = [start];
	// The region doubles as the to-do list: cells are added at the end and
	// visited in order, so there is no recursion to run out of stack.
	for (const cell of region) {
		for (const next of neighbours(grid, cell)) {
			if (grid[next[0]][next[1]] !== value || seen.has(String(next))) continue;
			seen.add(String(next));
			region.push(next);
		}
	}
	return region;
}

/** The grid split into its connected regions of equal values. */
export function regions<T>(grid: T[][]): Cell[][] {
	const done = grid.map((row) => row.map(() => false));
	const result: Cell[][] = [];
	grid.forEach((line, row) =>
		line.forEach((_, col) => {
			if (done[row][col]) return;
			const region = fill(grid, [row, col]);
			for (const [r, c] of region) done[r][c] = true;
			result.push(region);
		})
	);
	return result;
}
