import { search } from './exhaustive.ts';

interface Picking {
	/** How many of the prices have been decided. */
	decided: number;
	/** Indexes of the prices picked so far. */
	picked: number[];
	sum: number;
}

/**
 * Which of the prices add up to exactly `total`? Each price is either in or
 * out, so there are 2ⁿ ways to choose. With `prune`, a choice is dropped as
 * soon as it overshoots or can no longer reach the total. Returns the first
 * answer and how many partial choices were looked at.
 */
export function pickPrices(
	prices: number[],
	total: number,
	prune = true
): { picked: number[] | null; looked: number } {
	// What the prices from each index onwards add up to.
	const remaining = [0];
	for (const price of prices.toReversed()) remaining.unshift(remaining[0] + price);

	let looked = 0;
	const expand = ({ decided, picked, sum }: Picking): Picking[] => {
		looked++;
		const price = prices[decided];
		const options = [
			{ decided: decided + 1, picked: [...picked, decided], sum: sum + price },
			{ decided: decided + 1, picked, sum }
		];
		if (!prune) return options;
		return options.filter(
			(option) => option.sum <= total && option.sum + remaining[option.decided] >= total
		);
	};
	const isFinished = ({ decided, sum }: Picking) =>
		prune ? sum === total : decided === prices.length;

	for (const { picked, sum } of search({ decided: 0, picked: [], sum: 0 }, expand, isFinished)) {
		if (sum === total) return { picked, looked };
	}
	return { picked: null, looked };
}
