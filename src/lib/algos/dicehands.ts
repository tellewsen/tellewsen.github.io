import { sortBy, type Key } from './sortkeys.ts';

/**
 * How many of each face a roll has, largest group first: five of a kind is
 * [5], a full house [3, 2], two pairs [2, 2, 1], nothing at all [1, 1, 1, 1, 1].
 * Compared position by position, these come out in order of how good the roll is.
 */
export function shape(roll: number[]): number[] {
	const counts = new Map<number, number>();
	for (const die of roll) counts.set(die, (counts.get(die) ?? 0) + 1);
	return [...counts.values()].sort((a, b) => b - a);
}

/**
 * The key a roll is ranked by: its shape, then its dice from the most common
 * face down, highest face first among equals, to split rolls of one shape.
 */
export function rank(roll: number[]): Key {
	const count = (face: number) => roll.filter((die) => die === face).length;
	const dice = [...roll].sort((a, b) => count(b) - count(a) || b - a);
	return [...shape(roll), ...dice];
}

/** Rolls from best to worst. */
export const bestFirst = (rolls: number[][]): number[][] => sortBy(rolls, rank).reverse();
