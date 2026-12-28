import { describe, it, expect } from 'vitest';
import { solve, type Congruence } from './congruences.ts';

const c = (remainder: number, modulus: number): Congruence => ({
	remainder: BigInt(remainder),
	modulus: BigInt(modulus)
});

/** The slow way: try every x up to the product of the moduli. */
function bruteForce(congruences: Congruence[]): bigint | null {
	const limit = congruences.reduce((product, { modulus }) => product * modulus, 1n);
	for (let x = 0n; x < limit; x++) {
		if (congruences.every(({ remainder, modulus }) => x % modulus === remainder)) return x;
	}
	return null;
}

describe('solve', () => {
	it('finds the first x and the period', () => {
		expect(solve([c(3, 5), c(1, 7), c(4, 9)])).toEqual({ value: 148n, period: 315n });
	});

	it('has every x as the answer to no congruences', () => {
		expect(solve([])).toEqual({ value: 0n, period: 1n });
	});

	it('agrees with brute force, coprime or not', () => {
		for (let m1 = 1; m1 <= 9; m1++) {
			for (let m2 = 1; m2 <= 9; m2++) {
				for (let r1 = 0; r1 < m1; r1++) {
					for (let r2 = 0; r2 < m2; r2++) {
						const system = [c(r1, m1), c(r2, m2), c(1, 4)];
						expect(solve(system)?.value ?? null).toBe(bruteForce(system));
					}
				}
			}
		}
	});

	it('uses the least common multiple as the period when moduli share a factor', () => {
		expect(solve([c(2, 4), c(4, 6)])).toEqual({ value: 10n, period: 12n });
	});

	it('returns null when the congruences contradict each other', () => {
		expect(solve([c(0, 4), c(1, 6)])).toBeNull();
		expect(solve([c(0, 2), c(1, 2)])).toBeNull();
	});

	it('accepts remainders outside 0..modulus-1', () => {
		expect(solve([c(-1, 5), c(12, 7)])).toEqual(solve([c(4, 5), c(5, 7)]));
	});

	it('handles answers past 2^53', () => {
		const primes = [1009, 1013, 1019, 1021, 1031, 1033];
		const x = 1234567890123456789n % primes.reduce((p, m) => p * BigInt(m), 1n);
		const system = primes.map((m) => ({ remainder: x % BigInt(m), modulus: BigInt(m) }));
		expect(solve(system)?.value).toBe(x);
	});

	it('rejects a modulus of zero', () => {
		expect(() => solve([c(0, 0)])).toThrow(RangeError);
	});
});
