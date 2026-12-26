// Dice input shared by the dice-game assistants.

/** A die as entered so far: its face, or null while still blank. */
export type DieValue = number | null;

/** The face a click moves a die to: blank → 1 → 2 … 6 → 1. */
export function nextFace(value: DieValue): number {
	return value === null ? 1 : (value % 6) + 1;
}

export function rollDie(random: () => number = Math.random): number {
	return Math.floor(random() * 6) + 1;
}
