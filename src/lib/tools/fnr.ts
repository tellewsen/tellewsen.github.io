// Norwegian national identity numbers (fødselsnummer): six digits of birth
// date, a three-digit individual number, and two check digits.
// Rules: https://no.wikipedia.org/wiki/F%C3%B8dselsnummer
import type { CalendarDate } from './date.ts';

/** Individual numbers handed out per range of birth years, [from, to). */
const INDIVIDUAL_NUMBERS: { years: [number, number]; numbers: [number, number] }[] = [
	{ years: [1854, 1899], numbers: [500, 750] },
	{ years: [1900, 1999], numbers: [0, 500] },
	{ years: [2000, 2039], numbers: [500, 1000] }
];

const CHECK_WEIGHTS_1 = [3, 7, 6, 1, 8, 9, 4, 5, 2];
const CHECK_WEIGHTS_2 = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

/** Modulo-11 check digit; above 9 means the number can't be issued. */
function checkDigit(digits: number[], weights: number[]): number {
	const sum = digits.reduce((acc, digit, i) => acc + digit * weights[i], 0);
	return 11 - (sum % 11);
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
	const k2 = checkDigit([...digits, k1], CHECK_WEIGHTS_2);
	if (k1 > 9 || k2 > 9) return null;
	return [...digits, k1, k2].join('');
}

/** Every number this generates for a birth date, in order. Empty outside 1854–2039. */
export function getValidFnrs(date: CalendarDate): string[] {
	const range = INDIVIDUAL_NUMBERS.find(
		({ years: [first, last] }) => first <= date.year && date.year <= last
	);
	if (!range) return [];
	const [from, to] = range.numbers;
	const fnrs: string[] = [];
	for (let individual = from; individual < to; individual++) {
		const fnr = makeFnr(date, individual);
		if (fnr !== null) fnrs.push(fnr);
	}
	return fnrs;
}
