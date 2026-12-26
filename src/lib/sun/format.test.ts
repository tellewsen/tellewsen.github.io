import { describe, expect, it } from 'vitest';
import { hhmm, hoursMinutes, mmss } from './format.ts';

describe('hhmm', () => {
	it('pads hours and minutes', () => {
		expect(hhmm(0)).toBe('00:00');
		expect(hhmm(785)).toBe('13:05');
	});

	it('wraps times outside the day', () => {
		expect(hhmm(1440 + 30)).toBe('00:30');
		expect(hhmm(-30)).toBe('23:30');
	});
});

describe('mmss', () => {
	it('signs the offset', () => {
		expect(mmss(3.5)).toBe('+3:30');
		expect(mmss(-14.2)).toBe('−14:12');
		expect(mmss(0)).toBe('+0:00');
	});
});

describe('hoursMinutes', () => {
	it('splits fractional hours', () => {
		expect(hoursMinutes(18.82)).toBe('18 h 49 min');
		expect(hoursMinutes(6)).toBe('6 h 0 min');
	});
});
