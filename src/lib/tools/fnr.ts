// Norwegian national identity numbers (fødselsnummer): six digits of birth
// date, a three-digit individual number, and two check digits.
// Rules: https://no.wikipedia.org/wiki/F%C3%B8dselsnummer
// They hold for numbers issued before 2032, when the check digits change.
import type { CalendarDate } from './date.ts';

/**
 * Individual numbers per range of birth years, both ends inclusive. The year
 * ranges overlap: 1940–1999 has 900–999 on top of 000–499. With a two-digit
 * year the individual number is what tells the centuries apart.
 */
const INDIVIDUAL_NUMBERS: { years: [number, number]; numbers: [number, number] }[] = [
	{ years: [1900, 1999], numbers: [0, 499] },
	{ years: [1854, 1899], numbers: [500, 749] },
	{ years: [2000, 2039], numbers: [500, 999] },
	{ years: [1940, 1999], numbers: [900, 999] }
];

const CHECK_WEIGHTS_1 = [3, 7, 6, 1, 8, 9, 4, 5, 2];
const CHECK_WEIGHTS_2 = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

/** Modulo-11 check digit. 10 means no digit fits, so the number is never issued. */
function checkDigit(digits: number[], weights: number[]): number {
	const sum = digits.reduce((acc, digit, i) => acc + digit * weights[i], 0);
	return (11 - (sum % 11)) % 11;
}

const pad = (n: number, width: number) => String(n).padStart(width, '0');

function makeFnr({ year, month, day }: CalendarDate, individual: number): string | null {
	const digits = [
		...pad(day, 2),
		...pad(month, 2),
		...pad(year % 100, 2),
		...pad(individual, 3)
	].map(Number);
	const k1 = checkDigit(digits, CHECK_WEIGHTS_1);
	if (k1 === 10) return null;
	const k2 = checkDigit([...digits, k1], CHECK_WEIGHTS_2);
	if (k2 === 10) return null;
	return [...digits, k1, k2].join('');
}

/** Every valid number for a birth date, in ascending order. Empty outside 1854–2039. */
export function getValidFnrs(date: CalendarDate): string[] {
	const fnrs: string[] = [];
	for (const { years, numbers } of INDIVIDUAL_NUMBERS) {
		if (date.year < years[0] || date.year > years[1]) continue;
		for (let individual = numbers[0]; individual <= numbers[1]; individual++) {
			const fnr = makeFnr(date, individual);
			if (fnr !== null) fnrs.push(fnr);
		}
	}
	return fnrs;
}
