import { describe, it, expect } from 'vitest';
import { differences, next, previous, triangle } from './differences.ts';

const binomial = (n: number, k: number) => {
	let result = 1;
	for (let i = 1; i <= k; i++) result = (result * (n - k + i)) / i;
	return result;
};

describe('differences', () => {
	it('builds the triangle down to zeros', () => {
		expect(triangle([2, 5, 10, 17, 26])).toEqual([
			[2, 5, 10, 17, 26],
			[3, 5, 7, 9],
			[2, 2, 2],
			[0, 0]
		]);
		expect(differences([4])).toEqual([]);
	});

	it('continues polynomials in both directions', () => {
		const cubic = (n: number) => 2 * n ** 3 - 7 * n ** 2 + n + 4;
		const values = [0, 1, 2, 3, 4, 5].map(cubic);
		expect(next(values)).toBe(cubic(6));
		expect(previous(values)).toBe(cubic(-1));
		expect(next([5, 5, 5])).toBe(5);
		expect(next([10, 7, 4])).toBe(1);
	});

	it('handles a sequence too short to show its pattern', () => {
		expect(next([])).toBe(0);
		expect(next([7])).toBe(7);
		expect(next([1, 2, 4])).toBe(7);
		expect(previous([1, 2, 4])).toBe(1);
	});

	it('equals the alternating sum of binomial coefficients', () => {
		const sequences = [
			[3, 1, 4, 1, 5, 9, 2, 6],
			[1, 2, 4, 8, 16],
			[2, 5, 10, 17, 26]
		];
		for (const a of sequences) {
			const n = a.length;
			const sum = a.reduce((total, ak, k) => total + (-1) ** (n - 1 - k) * binomial(n, k) * ak, 0);
			expect(next(a)).toBe(sum);
		}
	});
});
