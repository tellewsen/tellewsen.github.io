import type { Rule } from './automata.ts';

/**
 * Moss on a stone wall. A bare stone grows moss when at least five of the
 * stones around it are mossy; moss dies off when fewer than four are.
 */
export const moss: Rule<boolean> = (mossy, around) => {
	const mossyAround = around.filter(Boolean).length;
	return mossy ? mossyAround >= 4 : mossyAround >= 5;
};

/** A wall with moss scattered over it. The same seed always gives the same wall. */
export function scatter(rows: number, cols: number, seed: number): boolean[][] {
	let state = seed;
	const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
	return Array.from({ length: rows }, () => Array.from({ length: cols }, () => random() < 0.47));
}
