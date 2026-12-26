// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import type { QueryResult } from '#lib/yatzy/parseResult.ts';
import Page from './+page.svelte';

const getRecommendation = vi.hoisted(() => vi.fn());
vi.mock('#lib/yatzy/wasmEngine.ts', () => ({ getRecommendation }));

const REROLL: QueryResult = {
	isRerollDecision: true,
	rerollOptions: [
		{ holdValues: [1, 1], expectedValue: 12.5 },
		{ holdValues: [1, 1, 1, 1, 1], expectedValue: 5 }
	]
};
const SCORE: QueryResult = {
	isRerollDecision: false,
	categoryOptions: [
		{ category: 0, categoryName: 'Ones', resultingScore: 5, expectedValue: 200 },
		{ category: 13, categoryName: 'Chance', resultingScore: 5, expectedValue: 190 }
	]
};

async function enterOnes() {
	for (let i = 1; i <= 5; i++)
		await fireEvent.click(screen.getByRole('button', { name: `Die ${i}` }));
}

describe('/utils/yatzy page', () => {
	beforeEach(() => {
		getRecommendation.mockReset();
	});

	it('asks the engine only once all five dice are in', async () => {
		getRecommendation.mockResolvedValue(REROLL);
		render(Page);
		expect(screen.getByText('Enter all five dice to see recommendations.')).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: 'Die 1' }));
		expect(getRecommendation).not.toHaveBeenCalled();
		await enterOnes();
		// Die 1 was clicked twice, so it shows a 2.
		expect(await screen.findByText(/Hold \[1,1\] — expected value 12\.50/)).toBeInTheDocument();
		expect(getRecommendation).toHaveBeenLastCalledWith(expect.anything(), [2, 1, 1, 1, 1]);
		expect(screen.getByText('★ Best move')).toBeInTheDocument();
	});

	it('holding dice blanks the rest and uses up a reroll', async () => {
		getRecommendation.mockResolvedValue(REROLL);
		render(Page);
		await enterOnes();
		await fireEvent.click(await screen.findByRole('button', { name: /Hold \[1,1\] —/ }));
		expect(screen.getByLabelText('Rerolls left: 1')).toBeInTheDocument();
		expect(screen.getAllByRole('button', { name: /^Clear die/ })).toHaveLength(2);
		expect(screen.getByText('Enter all five dice to see recommendations.')).toBeInTheDocument();
	});

	it('scores the chosen category and starts the next turn', async () => {
		getRecommendation.mockResolvedValue(SCORE);
		render(Page);
		await enterOnes();
		await fireEvent.click(await screen.findByRole('button', { name: /Ones — score 5/ }));
		expect(screen.getByText('5 (5/63 for bonus)')).toBeInTheDocument();
		expect(screen.queryAllByRole('button', { name: /^Clear die/ })).toHaveLength(0);
	});

	it('shows an engine failure, and clears it on a new game', async () => {
		getRecommendation.mockRejectedValue(new Error('engine exploded'));
		render(Page);
		await enterOnes();
		expect(await screen.findByText('engine exploded')).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: 'New game' }));
		expect(screen.queryByText('engine exploded')).not.toBeInTheDocument();
	});

	it('takes a score typed into the scorecard, and rejects an impossible one', async () => {
		render(Page);
		const row = () => screen.getByText('Sixes').parentElement!;
		await fireEvent.click(row().querySelector('button')!);
		const input = screen.getByRole('textbox', { name: 'Sixes' });
		await fireEvent.input(input, { target: { value: '7' } });
		await fireEvent.keyDown(input, { key: 'Enter' });
		expect(screen.getByText('Not a valid score for Sixes')).toBeInTheDocument();

		await fireEvent.input(input, { target: { value: '18' } });
		await fireEvent.keyDown(input, { key: 'Enter' });
		expect(row()).toHaveTextContent('18');
		expect(screen.getByText('18 (18/63 for bonus)')).toBeInTheDocument();
	});
});
