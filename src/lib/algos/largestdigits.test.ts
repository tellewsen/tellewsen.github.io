import { describe, it, expect } from 'vitest';
import { keptPositions, largest } from './largestdigits.ts';

/** The slow way: every way of choosing which digits to keep. */
function bruteForce(digits: string, keep: number): string {
	let best = '';
	const choose = (from: number, chosen: string) => {
		if (chosen.length === keep) {
			if (chosen > best) best = chosen;
			return;
		}
		for (let i = from; i < digits.length; i++) choose(i + 1, chosen + digits[i]);
	};
	choose(0, '');
	return best;
}

describe('largest digits', () => {
	it('keeps the digits that make the biggest number', () => {
		expect(largest('2914', 2)).toBe('94');
		expect(largest('1234567', 3)).toBe('567');
		expect(largest('9876543', 3)).toBe('987');
		expect(largest('5371935', 4)).toBe('7935');
		expect(largest('111', 2)).toBe('11');
	});

	it('handles keeping everything and nothing', () => {
		expect(largest('4071', 4)).toBe('4071');
		expect(largest('4071', 0)).toBe('');
	});

	it('agrees with trying every choice', () => {
		let seed = 9;
		const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
		for (let round = 0; round < 300; round++) {
			const digits = Array.from({ length: 1 + random(10) }, () => random(10)).join('');
			const keep = random(digits.length + 1);
			expect(largest(digits, keep)).toBe(bruteForce(digits, keep));
			const positions = keptPositions(digits, keep);
			expect(positions.map((i) => digits[i]).join('')).toBe(largest(digits, keep));
			expect(positions).toEqual([...positions].sort((a, b) => a - b));
		}
	});

	it('is quick on input far too long to brute force', () => {
		const digits = '31415926535897932384626433832795028841971693993751'.repeat(2000);
		expect(largest(digits, 12)).toBe('999999999999');
	});
});
