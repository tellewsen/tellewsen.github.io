import { describe, expect, it } from 'vitest';
import { getValidFnrs } from './fnr.ts';

const WEIGHTS_1 = [3, 7, 6, 1, 8, 9, 4, 5, 2, 1];
const WEIGHTS_2 = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2, 1];
const checks = (fnr: string, weights: number[]) =>
	weights.reduce((sum, weight, i) => sum + weight * Number(fnr[i]), 0) % 11 === 0;

describe('getValidFnrs', () => {
	// Counts and end points recorded from the implementation this one replaced.
	it.each([
		[{ year: 1990, month: 2, day: 1 }, 334, '01029000073', '01029049951'],
		[{ year: 1880, month: 12, day: 31 }, 169, '31128050291', '31128074824'],
		[{ year: 2005, month: 6, day: 15 }, 333, '15060550015', '15060599812'],
		[{ year: 1950, month: 7, day: 4 }, 336, '04075000028', '04075049825'],
		[{ year: 1999, month: 12, day: 31 }, 335, '31129900183', '31129949719'],
		[{ year: 2000, month: 1, day: 1 }, 335, '01010050053', '01010099931']
	])('lists the numbers for %o', (date, count, first, last) => {
		const fnrs = getValidFnrs(date);
		expect(fnrs).toHaveLength(count);
		expect(fnrs[0]).toBe(first);
		expect(fnrs.at(-1)).toBe(last);
	});

	it('only produces numbers whose check digits hold', () => {
		for (const fnr of getValidFnrs({ year: 1990, month: 2, day: 1 })) {
			expect(fnr).toMatch(/^010290\d{5}$/);
			expect(checks(fnr, WEIGHTS_1)).toBe(true);
			expect(checks(fnr, WEIGHTS_2)).toBe(true);
		}
	});

	it('has nothing outside the years the scheme covers', () => {
		expect(getValidFnrs({ year: 1850, month: 1, day: 1 })).toEqual([]);
		expect(getValidFnrs({ year: 2040, month: 1, day: 1 })).toEqual([]);
	});
});
