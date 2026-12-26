import { describe, expect, it } from 'vitest';
import { formatDate, parseDate, toCalendarDate } from './date.ts';

describe('parseDate', () => {
	it('reads the three supported formats', () => {
		const expected = { year: 1990, month: 2, day: 1 };
		expect(parseDate('01/02/1990')).toEqual(expected);
		expect(parseDate('01.02.1990')).toEqual(expected);
		expect(parseDate('1990-02-01')).toEqual(expected);
		expect(parseDate(' 1/2/1990 ')).toEqual(expected);
	});

	it('rejects days that do not exist', () => {
		expect(parseDate('31/02/1990')).toBeNull();
		expect(parseDate('29/02/1900')).toBeNull();
		expect(parseDate('00/01/1990')).toBeNull();
		expect(parseDate('01/13/1990')).toBeNull();
	});

	it('accepts a leap day', () => {
		expect(parseDate('29/02/2000')).toEqual({ year: 2000, month: 2, day: 29 });
	});

	it('rejects other text', () => {
		for (const text of ['', '01/02/90', '1990/02/01', 'today', '01/02/1990x']) {
			expect(parseDate(text)).toBeNull();
		}
	});
});

describe('formatDate', () => {
	it('pads day and month', () => {
		expect(formatDate({ year: 2005, month: 6, day: 5 })).toBe('05/06/2005');
	});

	it('round-trips through parseDate', () => {
		const date = { year: 1880, month: 12, day: 31 };
		expect(parseDate(formatDate(date))).toEqual(date);
	});
});

describe('toCalendarDate', () => {
	it('takes the local day', () => {
		expect(toCalendarDate(new Date(2026, 11, 26, 23, 59))).toEqual({
			year: 2026,
			month: 12,
			day: 26
		});
	});
});
