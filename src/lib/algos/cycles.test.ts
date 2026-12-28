import { describe, it, expect } from 'vitest';
import { findCycle, gcd, lcm, stateAfter } from './cycles.ts';
import { apply, loops, riffle, shufflesToRestore } from './shuffle.ts';

describe('findCycle', () => {
	it('finds a cycle that starts at once', () => {
		expect(findCycle(0, (n) => (n + 1) % 7)).toEqual({ lead: 0, length: 7 });
	});

	it('finds the lead-in before a cycle', () => {
		// 2 → 4 → 16 → 11 → 16 …  (squaring mod 35)
		expect(findCycle(2, (n) => (n * n) % 35)).toEqual({ lead: 2, length: 2 });
	});

	it('compares states by key', () => {
		const next = ([a, b]: number[]) => [b, (a + b) % 10];
		// The last digits of the Fibonacci numbers repeat every 60.
		expect(findCycle([0, 1], next, String)).toEqual({ lead: 0, length: 60 });
	});

	it('jumps ahead to the state after a huge number of steps', () => {
		const next = (n: number) => (n * n) % 35;
		const slow = (steps: number) => {
			let n = 2;
			for (let i = 0; i < steps; i++) n = next(n);
			return n;
		};
		for (const steps of [0, 1, 2, 3, 4, 5, 100, 101]) {
			expect(stateAfter(2, next, steps)).toBe(slow(steps));
		}
		expect(stateAfter(2, next, 1e15)).toBe(slow(2 + ((1e15 - 2) % 2)));
	});
});

describe('lcm', () => {
	it('combines periods', () => {
		expect(gcd(12n, 18n)).toBe(6n);
		expect(lcm(4n, 6n, 10n)).toBe(60n);
		expect(lcm()).toBe(1n);
		expect(lcm(7n)).toBe(7n);
	});
});

describe('shuffle', () => {
	it('interleaves the two halves', () => {
		expect(apply(['a', 'b', 'c', 'd', 'e', 'f'], riffle(6))).toEqual([
			'a',
			'd',
			'b',
			'e',
			'c',
			'f'
		]);
		expect(apply(['a', 'b', 'c', 'd', 'e', 'f'], riffle(6, true))).toEqual([
			'd',
			'a',
			'e',
			'b',
			'f',
			'c'
		]);
	});

	it('restores 52 cards after 8 out-shuffles or 52 in-shuffles', () => {
		expect(shufflesToRestore(riffle(52))).toBe(8n);
		expect(shufflesToRestore(riffle(52, true))).toBe(52n);
	});

	it('predicts what repeating the shuffle shows', () => {
		for (let cards = 2; cards <= 40; cards += 2) {
			for (const inShuffle of [false, true]) {
				const shuffle = riffle(cards, inShuffle);
				const start = Array.from({ length: cards }, (_, i) => i);
				let deck = apply(start, shuffle);
				let count = 1n;
				while (deck.some((card, i) => card !== i)) {
					deck = apply(deck, shuffle);
					count++;
				}
				expect(shufflesToRestore(shuffle)).toBe(count);
			}
		}
	});

	it('splits the positions into loops', () => {
		expect(loops(riffle(8))).toEqual([[0], [1, 2, 4], [3, 6, 5], [7]]);
	});
});
