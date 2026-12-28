import { describe, it, expect } from 'vitest';
import { search } from './exhaustive.ts';
import { pickPrices } from './receipt.ts';

describe('search', () => {
	it('visits every combination, in order', () => {
		const words = [
			...search(
				'',
				(s) => ['a', 'b'].map((c) => s + c),
				(s) => s.length === 3
			)
		];
		expect(words).toEqual(['aaa', 'aab', 'aba', 'abb', 'baa', 'bab', 'bba', 'bbb']);
	});

	it('finds every arrangement when choices use things up', () => {
		const orders = [
			...search(
				[] as number[],
				(order) => [1, 2, 3].filter((n) => !order.includes(n)).map((n) => [...order, n]),
				(order) => order.length === 3
			)
		];
		expect(orders).toHaveLength(6);
		expect(orders[0]).toEqual([1, 2, 3]);
		expect(orders.at(-1)).toEqual([3, 2, 1]);
	});

	it('stops early when the caller has what it needs', () => {
		let expanded = 0;
		const numbers = search(
			0,
			(n) => {
				expanded++;
				return [n * 2 + 1, n * 2 + 2];
			},
			(n) => n > 1000
		);
		expect(numbers.next().value).toBe(1023);
		expect(expanded).toBeLessThan(20);
	});
});

describe('pickPrices', () => {
	const prices = [1250, 300, 799, 450, 1999, 620, 85, 940];
	const sum = (picked: number[]) => picked.reduce((total, i) => total + prices[i], 0);

	it('finds prices that add up, with and without pruning', () => {
		for (const prune of [true, false]) {
			const { picked } = pickPrices(prices, 2134, prune);
			expect(picked).not.toBeNull();
			expect(sum(picked!)).toBe(2134);
		}
	});

	it('reports when nothing adds up', () => {
		expect(pickPrices(prices, 2135).picked).toBeNull();
		expect(pickPrices(prices, 2135, false).picked).toBeNull();
		expect(pickPrices(prices, 999999).picked).toBeNull();
	});

	it('looks at far fewer choices when pruning', () => {
		const pruned = pickPrices(prices, 2135).looked;
		const all = pickPrices(prices, 2135, false).looked;
		expect(all).toBe(2 ** prices.length - 1);
		expect(pruned).toBeLessThan(all / 3);
	});

	it('agrees with trying every subset on random prices', () => {
		let seed = 21;
		const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
		for (let round = 0; round < 100; round++) {
			const list = Array.from({ length: 1 + random(9) }, () => 1 + random(30));
			const total = random(80);
			let possible = false;
			for (let mask = 0; mask < 2 ** list.length && !possible; mask++) {
				possible = list.reduce((s, p, i) => s + (mask & (1 << i) ? p : 0), 0) === total;
			}
			expect(pickPrices(list, total).picked !== null).toBe(possible);
		}
	});
});
