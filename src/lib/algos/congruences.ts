/** x ≡ remainder (mod modulus): x leaves `remainder` when divided by `modulus`. */
export interface Congruence {
	remainder: bigint;
	modulus: bigint;
}

/** Every answer is `value + k · period` for k = 0, 1, 2, … */
export interface Solution {
	value: bigint;
	period: bigint;
}

/**
 * The smallest x ≥ 0 that satisfies every congruence, and the period the
 * answers repeat with. Null when no x satisfies them all.
 */
export function solve(congruences: Congruence[]): Solution | null {
	let value = 0n;
	let period = 1n;
	for (const { remainder, modulus } of congruences) {
		if (modulus <= 0n) throw new RangeError('modulus must be positive');
		const target = ((remainder % modulus) + modulus) % modulus;
		// Stepping by `period` keeps every earlier congruence satisfied. The
		// candidates' remainders repeat after this many steps, so a hit comes
		// within them or not at all.
		let tries = modulus / gcd(period, modulus);
		while (value % modulus !== target) {
			if (--tries === 0n) return null;
			value += period;
		}
		period = (period / gcd(period, modulus)) * modulus;
	}
	return { value, period };
}

function gcd(a: bigint, b: bigint): bigint {
	while (b) [a, b] = [b, a % b];
	return a;
}
