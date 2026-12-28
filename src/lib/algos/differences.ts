/** The gaps between neighbours: one value shorter than the sequence. */
export function differences(sequence: number[]): number[] {
	return sequence.slice(1).map((value, i) => value - sequence[i]);
}

/** The sequence, its differences, their differences, … down to a row of zeros. */
export function triangle(sequence: number[]): number[][] {
	const rows = [sequence];
	while (rows.at(-1)!.some((value) => value !== 0)) rows.push(differences(rows.at(-1)!));
	return rows;
}

/** The value that continues the pattern: each row's new end is its old end plus the one below. */
export function next(sequence: number[]): number {
	return triangle(sequence).reduceRight((below, row) => (row.at(-1) ?? 0) + below, 0);
}

/** The value that would come before the first. */
export function previous(sequence: number[]): number {
	return triangle(sequence).reduceRight((below, row) => (row[0] ?? 0) - below, 0);
}
