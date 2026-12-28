import { add, scale, turn, type Vec } from './rotation.ts';

export interface Robot {
	position: Vec;
	/** One step in the direction it faces. */
	heading: Vec;
}

/** At the origin, facing east. */
export const START: Robot = { position: [0, 0], heading: [1, 0] };

/** `L` and `R` turn a quarter on the spot; a number moves that many steps forward. */
export type Command = 'L' | 'R' | number;

export function obey({ position, heading }: Robot, command: Command): Robot {
	if (command === 'L') return { position, heading: turn(heading, 1) };
	if (command === 'R') return { position, heading: turn(heading, -1) };
	return { position: add(position, scale(heading, command)), heading };
}
