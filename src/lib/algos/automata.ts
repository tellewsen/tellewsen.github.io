/** Decides a square's next value from its own value and the values around it. */
export type Rule<T> = (value: T, around: T[]) => T;

/** The values of the up to eight squares around a square. */
export function around<T>(grid: T[][], row: number, col: number): T[] {
	const values: T[] = [];
	for (let r = row - 1; r <= row + 1; r++) {
		for (let c = col - 1; c <= col + 1; c++) {
			if ((r !== row || c !== col) && grid[r]?.[c] !== undefined) values.push(grid[r][c]);
		}
	}
	return values;
}

/**
 * One round: every square changes at the same moment. The new grid is built
 * from the old one, which is left untouched, so no square ever sees a
 * neighbour that has already changed this round.
 */
export function step<T>(grid: T[][], rule: Rule<T>): T[][] {
	return grid.map((line, row) => line.map((value, col) => rule(value, around(grid, row, col))));
}

/** Rounds are repeated until one changes nothing, or `limit` rounds have passed. */
export function settle<T>(
	grid: T[][],
	rule: Rule<T>,
	limit = 1000
): { grid: T[][]; rounds: number; settled: boolean } {
	for (let rounds = 0; rounds < limit; rounds++) {
		const next = step(grid, rule);
		if (next.every((line, row) => line.every((value, col) => value === grid[row][col]))) {
			return { grid, rounds, settled: true };
		}
		grid = next;
	}
	return { grid, rounds: limit, settled: false };
}
