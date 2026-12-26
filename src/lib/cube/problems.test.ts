import { describe, expect, it } from 'vitest';
import { marksToFlash } from './problems';

const problems = [
	{ message: 'a', marks: [1, 2] },
	{ message: 'b', marks: [] },
	{ message: 'c', marks: [7] }
];

describe('marksToFlash', () => {
	it('flashes every mark when nothing is focused', () => {
		expect(marksToFlash(problems, null)).toEqual([1, 2, 7]);
	});

	it('narrows to the focused problem', () => {
		expect(marksToFlash(problems, 2)).toEqual([7]);
		expect(marksToFlash(problems, 1)).toEqual([]);
	});

	it('falls back to everything when the focused problem is gone', () => {
		expect(marksToFlash(problems, 5)).toEqual([1, 2, 7]);
	});
});
