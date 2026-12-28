import { neighbours, type Cell } from './floodfill.ts';
import { cheapestRoute, type Route } from './shortestpath.ts';

/**
 * The least tiring walk across a map from corner to corner, where each
 * number is the effort of stepping onto that square.
 */
export function easiestWalk(effort: number[][]): Route<Cell> | null {
	const goal: Cell = [effort.length - 1, effort[0].length - 1];
	return cheapestRoute<Cell>(
		[0, 0],
		goal,
		(cell) => neighbours(effort, cell).map((next) => [next, effort[next[0]][next[1]]]),
		String
	);
}
