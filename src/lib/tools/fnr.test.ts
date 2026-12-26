import { describe, expect, it } from 'vitest';
import type { CalendarDate } from './date.ts';
import { getValidFnrs } from './fnr.ts';

const WEIGHTS_1 = [3, 7, 6, 1, 8, 9, 4, 5, 2, 1];
const WEIGHTS_2 = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2, 1];
const checks = (fnr: string, weights: number[]) =>
	weights.reduce((sum, weight, i) => sum + weight * Number(fnr[i]), 0) % 11 === 0;

/** Which century an individual number puts a two-digit year in, or null if none. */
function birthYear(yy: number, individual: number): number | null {
	if (individual <= 499) return 1900 + yy;
	if (individual <= 749 && yy >= 54) return 1800 + yy;
	if (individual >= 900 && yy >= 40) return 1900 + yy;
	if (yy <= 39) return 2000 + yy;
	return null;
}

/**
 * The same list found the slow way: try all 100 000 endings and keep those
 * that pass both checksums and belong to the birth year. Shares no code with
 * the generator, which builds the check digits instead of testing them.
 */
function bruteForce({ year, month, day }: CalendarDate): string[] {
	const two = (n: number) => String(n).padStart(2, '0');
	const prefix = two(day) + two(month) + two(year % 100);
	const found: string[] = [];
	for (let ending = 0; ending < 100_000; ending++) {
		const fnr = prefix + String(ending).padStart(5, '0');
		if (birthYear(year % 100, Math.floor(ending / 100)) !== year) continue;
		if (checks(fnr, WEIGHTS_1) && checks(fnr, WEIGHTS_2)) found.push(fnr);
	}
	return found;
}

const DATES: CalendarDate[] = [
	{ year: 1854, month: 1, day: 1 },
	{ year: 1880, month: 12, day: 31 },
	{ year: 1899, month: 12, day: 31 },
	{ year: 1900, month: 1, day: 1 },
	{ year: 1939, month: 12, day: 31 },
	{ year: 1940, month: 1, day: 1 },
	{ year: 1950, month: 7, day: 4 },
	{ year: 1990, month: 2, day: 1 },
	{ year: 1999, month: 12, day: 31 },
	{ year: 2000, month: 1, day: 1 },
	{ year: 2005, month: 6, day: 15 },
	{ year: 2024, month: 2, day: 29 },
	{ year: 2039, month: 12, day: 31 }
];

describe('getValidFnrs', () => {
	it.each(DATES)('matches a brute-force search for %o', (date) => {
		expect(getValidFnrs(date)).toEqual(bruteForce(date));
	});

	it('uses the individual numbers of the birth year', () => {
		const individuals = (date: CalendarDate) =>
			getValidFnrs(date).map((fnr) => Number(fnr.slice(6, 9)));
		const inRanges = (n: number, ...ranges: [number, number][]) =>
			ranges.some(([from, to]) => from <= n && n <= to);

		const born1880 = individuals({ year: 1880, month: 12, day: 31 });
		const born1939 = individuals({ year: 1939, month: 12, day: 31 });
		const born1990 = individuals({ year: 1990, month: 2, day: 1 });
		const born2005 = individuals({ year: 2005, month: 6, day: 15 });

		expect(born1880.every((n) => inRanges(n, [500, 749]))).toBe(true);
		expect(born1939.every((n) => inRanges(n, [0, 499]))).toBe(true);
		expect(born1990.every((n) => inRanges(n, [0, 499], [900, 999]))).toBe(true);
		expect(born1990.some((n) => n >= 900)).toBe(true);
		expect(born2005.every((n) => inRanges(n, [500, 999]))).toBe(true);
	});

	it('keeps numbers whose check digit is 0 and drops those where it would be 10', () => {
		const fnrs = getValidFnrs({ year: 1990, month: 2, day: 1 });
		expect(fnrs.some((fnr) => fnr[9] === '0')).toBe(true);
		expect(fnrs.some((fnr) => fnr[10] === '0')).toBe(true);
		// The first check digit comes out as 10 for 010290 004, the second for 010290 007.
		expect(fnrs.some((fnr) => fnr.startsWith('010290004'))).toBe(false);
		expect(fnrs.some((fnr) => fnr.startsWith('010290007'))).toBe(false);
	});

	it('has nothing outside the years the scheme covers', () => {
		expect(getValidFnrs({ year: 1853, month: 12, day: 31 })).toEqual([]);
		expect(getValidFnrs({ year: 2040, month: 1, day: 1 })).toEqual([]);
	});
});
