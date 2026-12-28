import { evolve, type Counts } from './buckets.ts';

/** A cell buds off a daughter this often, in hours. */
export const BUD_EVERY = 3;
/** Extra hours a newborn needs before its first bud. */
export const GROW = 2;
/** The timer a newborn starts with. A cell's state is the hours until it next buds. */
export const NEWBORN = BUD_EVERY + GROW - 1;

/** What one cell turns into after an hour: itself, or itself and a daughter. */
export const nextHour = (timer: number): number[] =>
	timer > 0 ? [timer - 1] : [BUD_EVERY - 1, NEWBORN];

/** The colony grown from one newborn cell. */
export const colonyAfter = (hours: number): Counts<number> => evolve([NEWBORN], nextHour, hours);
