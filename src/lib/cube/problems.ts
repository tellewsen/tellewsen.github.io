/**
 * Something wrong with an entered position, with what to point at on the
 * model: facelet indices on the cube, slots on the Mastermorphix.
 */
export interface Problem {
	message: string;
	marks: number[];
}

/** Marks to flash: the focused problem's, or every problem's when none is focused. */
export function marksToFlash(problems: Problem[], focused: number | null): number[] {
	return problems[focused ?? -1]?.marks ?? problems.flatMap((problem) => problem.marks);
}
