import { describe, expect, it } from 'vitest';
import { dateLabel, monthStarts, niceTicks, range, steppedDay } from './chart.ts';

describe('monthStarts', () => {
	it('gives the day index of each month start', () => {
		expect(monthStarts(2025)).toEqual([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]);
	});

	it('shifts March onward in a leap year', () => {
		expect(monthStarts(2024).slice(0, 4)).toEqual([0, 31, 60, 91]);
	});
});

describe('dateLabel', () => {
	it('names the day for a day-of-year index', () => {
		expect(dateLabel(2025, 0)).toBe('1 Jan');
		expect(dateLabel(2025, 171)).toBe('21 Jun');
	});
});

describe('steppedDay', () => {
	it('steps by a day with the arrows and a month with page keys', () => {
		expect(steppedDay('ArrowRight', 10, 365)).toBe(11);
		expect(steppedDay('ArrowLeft', 10, 365)).toBe(9);
		expect(steppedDay('PageUp', 10, 365)).toBe(40);
		expect(steppedDay('PageDown', 40, 365)).toBe(10);
	});

	it('wraps round the year', () => {
		expect(steppedDay('ArrowRight', 364, 365)).toBe(0);
		expect(steppedDay('ArrowLeft', 0, 365)).toBe(364);
	});

	it('ignores other keys', () => {
		expect(steppedDay('Enter', 10, 365)).toBeNull();
		expect(steppedDay('toString', 10, 365)).toBeNull();
	});
});

describe('range', () => {
	it('includes both ends', () => {
		expect(range(-10, 10, 5)).toEqual([-10, -5, 0, 5, 10]);
	});
});

describe('niceTicks', () => {
	it('covers the data with round steps', () => {
		expect(niceTicks(0, 24)).toEqual([0, 5, 10, 15, 20, 25]);
		expect(niceTicks(-23.4, 23.4)).toEqual([-30, -20, -10, 0, 10, 20, 30]);
	});

	it('widens a flat series so the axis has a span', () => {
		const ticks = niceTicks(12, 12);
		expect(ticks[0]).toBeLessThan(12);
		expect(ticks.at(-1)).toBeGreaterThan(12);
	});
});
