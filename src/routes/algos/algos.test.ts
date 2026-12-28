// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/svelte';
import { ALGOS } from '#lib/algos.ts';
import Index from './+page.svelte';
import Automata from './(algo)/automata/+page.svelte';
import Brackets from './(algo)/brackets/+page.svelte';
import Exhaustive from './(algo)/exhaustive/+page.svelte';
import GridLines from './(algo)/grid-lines/+page.svelte';
import LargestDigits from './(algo)/largest-digits/+page.svelte';
import MachinePage from './(algo)/machine/+page.svelte';
import Median from './(algo)/median/+page.svelte';
import SlidingWindow from './(algo)/sliding-window/+page.svelte';
import SortKeys from './(algo)/sort-keys/+page.svelte';
import SparseGrid from './(algo)/sparse-grid/+page.svelte';
import Buckets from './(algo)/buckets/+page.svelte';
import Congruences from './(algo)/congruences/+page.svelte';
import Cycles from './(algo)/cycles/+page.svelte';
import Differences from './(algo)/differences/+page.svelte';
import FloodFill from './(algo)/flood-fill/+page.svelte';
import Intervals from './(algo)/intervals/+page.svelte';
import Parsing from './(algo)/parsing/+page.svelte';
import Rotation from './(algo)/rotation/+page.svelte';
import ShortestPath from './(algo)/shortest-path/+page.svelte';

const text = (testId: string) => screen.getByTestId(testId).textContent;
const type = (label: string, value: string) =>
	fireEvent.input(screen.getByLabelText(label), { target: { value } });

describe('/algos', () => {
	it('has a page for every entry in the registry, and the other way round', () => {
		const pages = Object.keys(import.meta.glob('/src/routes/algos/*/*/+page.svelte'));
		expect(pages.map((path) => path.split('/').at(-2)).sort()).toEqual(
			ALGOS.map((algo) => algo.slug).sort()
		);
	});

	it('lists every technique on the index', () => {
		render(Index);
		for (const { slug, title } of ALGOS) {
			expect(screen.getByText(title).closest('a')).toHaveAttribute('href', `/algos/${slug}`);
		}
	});
});

describe('/algos tag filter', () => {
	const titles = (container: HTMLElement) =>
		[...container.querySelectorAll('.algo-title')].map((title) => title.textContent);

	it('narrows the list to one subject and back', async () => {
		const { container } = render(Index);
		await fireEvent.click(screen.getByRole('button', { name: 'grids' }));
		const grids = ALGOS.filter((algo) => algo.tags.includes('grids')).map((algo) => algo.title);
		expect(grids.length).toBeGreaterThan(2);
		expect(grids.length).toBeLessThan(ALGOS.length);
		expect(titles(container)).toEqual(grids);
		expect(screen.getByRole('button', { name: 'grids' })).toHaveAttribute('aria-pressed', 'true');
		await fireEvent.click(screen.getByRole('button', { name: 'grids' }));
		expect(titles(container)).toHaveLength(ALGOS.length);
		await fireEvent.click(screen.getByRole('button', { name: 'number theory' }));
		await fireEvent.click(screen.getByRole('button', { name: 'all' }));
		expect(titles(container)).toHaveLength(ALGOS.length);
	});
});

describe('/algos/buckets page', () => {
	it('shows the colony after a day as buckets and as a list', () => {
		const { container } = render(Buckets);
		expect(text('total')).toBe('48');
		expect(text('bucket-0')).toBe('7');
		expect(text('bucket-4')).toBe('10');
		expect(container.querySelectorAll('.dots span')).toHaveLength(48);
	});

	it('keeps exact counts when the list is far too long to draw', async () => {
		const { container } = render(Buckets);
		await fireEvent.input(screen.getByLabelText(/hours/), { target: { value: '300' } });
		expect(text('total')).toBe('80,915,986,011,465,985,178,590');
		expect(screen.getByText('Too many cells to draw.')).toBeInTheDocument();
		expect(container.querySelector('.dots')).toBeNull();
		expect(screen.getByText(/a list of 647.3 ZB/)).toBeInTheDocument();
	});

	it('shows the source it runs', () => {
		const { container } = render(Buckets);
		expect(container.querySelectorAll('pre.shiki')).toHaveLength(2);
		expect(container.querySelector('pre.shiki')!.textContent).toContain('export function step');
	});
});

describe('/algos/congruences page', () => {
	it('solves the three lights and shows what it tried', () => {
		const { container } = render(Congruences);
		expect(text('answer')).toBe('148');
		expect(text('period')).toBe('315');
		expect(text('tried-0')).toBe('0, 1, 2, 3');
		expect(text('tried-1')).toBe('3, 8');
		expect(text('tried-2')).toBe('8, 43, 78, 113, 148');
		expect(screen.getByText('11').tagName).toBe('STRONG');
		expect(container.querySelectorAll('circle.tried')).toHaveLength(11);
	});

	it('says so when the lights never line up', async () => {
		render(Congruences);
		await fireEvent.click(screen.getByRole('button', { name: 'Remove light 3' }));
		await type('Light 1 period', '4');
		await type('Light 1 first flash', '0');
		await type('Light 2 period', '6');
		await type('Light 2 first flash', '1');
		expect(text('never')).toContain('light 2 never flashes');
		expect(text('tried-1')).toBe('none fits');
	});

	it('elides long runs of candidates and drops the timeline for a late answer', async () => {
		const { container } = render(Congruences);
		await type('Light 3 period', '1000');
		await type('Light 3 first flash', '993');
		expect(text('answer')).toBe('5,993');
		expect(text('tried-2')).toBe('8, 43, 78, 113, 148, 183, …, 5,993');
		expect(container.querySelector('svg')).toBeNull();
	});

	it('adds lights and rejects bad input', async () => {
		render(Congruences);
		await fireEvent.click(screen.getByRole('button', { name: '+ add a light' }));
		expect(text('answer')).toBe('148');
		expect(text('period')).toBe('1,260');
		await type('Light 4 period', '0');
		expect(screen.getByRole('alert').textContent).toContain('Light 4');
		await type('Light 4 period', '4');
		await type('Light 4 first flash', '9');
		expect(screen.getByRole('alert').textContent).toContain('before second 4');
	});
});

describe('/algos/cycles page', () => {
	const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

	it('brings ten cards back after the predicted number of shuffles', async () => {
		render(Cycles);
		expect(text('needed')).toBe('6');
		for (let i = 0; i < 5; i++) {
			await click('Shuffle');
			expect(text('status')).not.toContain('back in order');
		}
		await click('Shuffle');
		expect(text('shuffles')).toBe('6');
		expect(text('status')).toContain('back in order');
		expect(text('deck')).toBe('12345678910');
	});

	it('needs 8 out-shuffles or 52 in-shuffles for a full deck', async () => {
		render(Cycles);
		await click('Shuffle');
		await fireEvent.input(screen.getByLabelText(/cards/), { target: { value: '52' } });
		expect(text('shuffles')).toBe('0');
		expect(text('needed')).toBe('8');
		await fireEvent.click(screen.getByLabelText('top card goes second'));
		expect(text('needed')).toBe('52');
	});
});

describe('/algos/intervals page', () => {
	it('merges the stretches and answers for one house', async () => {
		render(Intervals);
		expect(text('merged')).toBe('3–41, 60–72');
		expect(text('houses')).toBe('52');
		expect(text('asked')).toBe('Yes');
		await type('Is number', '50');
		expect(text('asked')).toBe('No');
	});

	it('follows edits and rejects a stretch that runs backwards', async () => {
		const { container } = render(Intervals);
		await type('Stretch 3 to', '59');
		expect(text('merged')).toBe('3–72');
		expect(container.querySelectorAll('rect.merged')).toHaveLength(1);
		await type('Stretch 1 to', '5');
		expect(screen.getByRole('alert').textContent).toContain('Stretch 1');
	});
});

describe('/algos/differences page', () => {
	it('continues the sequence both ways', () => {
		render(Differences);
		expect(text('after-0')).toBe('37');
		expect(text('before-0')).toBe('1');
		expect(text('after-1')).toBe('11');
		expect(text('after-2')).toBe('2');
	});

	it('guesses 31 after the powers of two, and rejects text', async () => {
		render(Differences);
		await type('Sequence', '1 2 4 8 16');
		expect(text('after-0')).toBe('31');
		await type('Sequence', '1, two');
		expect(screen.getByRole('alert')).toBeInTheDocument();
	});
});

describe('/algos/rotation page', () => {
	const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

	it('drives the robot with complex arithmetic', async () => {
		render(Rotation);
		expect(text('position')).toBe('1 + 3i');
		expect(text('heading')).toBe('−1');
		await click('Left');
		expect(text('heading')).toBe('−i');
		await click('Forward');
		expect(text('position')).toBe('1 + 2i');
		await click('Reset');
		expect(text('position')).toBe('0');
		expect(text('heading')).toBe('1');
		await click('Right');
		await click('Forward');
		expect(text('position')).toBe('−i');
	});
});

describe('/algos/flood-fill page', () => {
	it('counts islands, growing one and splitting another as squares change', async () => {
		render(FloodFill);
		expect(text('islands')).toBe('7');
		expect(text('largest')).toBe('8');
		await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 10: water' }));
		expect(text('islands')).toBe('7');
		expect(text('largest')).toBe('9');
		await fireEvent.click(screen.getByRole('button', { name: 'Row 6, column 2: land' }));
		expect(text('islands')).toBe('8');
	});
});

describe('/algos/shortest-path page', () => {
	it('finds the easiest walk and reroutes when a square gets harder', async () => {
		const { container } = render(ShortestPath);
		const before = Number(text('cost'));
		const walk = [...container.querySelectorAll('.map .on')];
		expect(walk.slice(1).reduce((sum, square) => sum + Number(square.textContent), 0)).toBe(before);
		for (let i = 0; i < 8; i++) await fireEvent.click(walk[2]);
		expect(Number(text('cost'))).toBeGreaterThan(before);
	});
});

describe('/algos/parsing page', () => {
	it('evaluates the expression and draws its tree', () => {
		const { container } = render(Parsing);
		expect(text('value')).toBe('24');
		expect(container.querySelectorAll('.tree .name')).toHaveLength(4);
	});

	it('points at the place it got stuck', async () => {
		render(Parsing);
		await type('Expression', 'sum(1, 2');
		expect(screen.getByRole('alert').textContent).toBe('sum(1, 2\n        ^ expected ")"');
	});
});

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('/algos/sliding-window page', () => {
	it('builds each total from the one before', async () => {
		render(SlidingWindow);
		expect(text('sum')).toBe('20,100');
		expect(text('update')).toContain('= 21,200 + 3,000 − 4,100');
		expect(text('best')).toBe('6');
		await fireEvent.input(screen.getByLabelText(/starting on day/), { target: { value: '0' } });
		expect(text('sum')).toBe('20,100');
		expect(screen.getByText(/first window has to be added up in full/)).toBeInTheDocument();
	});

	it('keeps the window on the chart when it gets wider', async () => {
		render(SlidingWindow);
		await fireEvent.input(screen.getByLabelText(/starting on day/), { target: { value: '11' } });
		await fireEvent.input(screen.getByLabelText(/Window of/), { target: { value: '7' } });
		expect(text('sum')).toBe('46,400');
		expect(text('best')).toBe('4');
	});
});

describe('/algos/largest-digits page', () => {
	it('marks the digits it keeps', async () => {
		const { container } = render(LargestDigits);
		expect(text('largest')).toBe('9650');
		expect(container.querySelectorAll('.digits .kept')).toHaveLength(4);
		await type('Digits', '1234');
		expect(text('largest')).toBe('1234');
		await type('Digits', '12a4');
		expect(screen.getByRole('alert')).toBeInTheDocument();
	});
});

describe('/algos/sort-keys page', () => {
	it('lists the rolls best first and takes new ones', async () => {
		const { container } = render(SortKeys);
		expect(text('roll-0')).toBe('2 2 2 2 2');
		expect(text('roll-1')).toBe('3 3 5 5 5');
		expect(text('roll-2')).toBe('4 4 4 6 6');
		expect(text('roll-5')).toBe('1 2 3 4 6');
		await press('Roll five dice');
		expect(container.querySelectorAll('tbody tr')).toHaveLength(7);
	});
});

describe('/algos/median page', () => {
	it('shows the median beating the mean on distance', () => {
		render(Median);
		expect(text('median')).toBe('15');
		expect(text('mean')).toBe('29.6');
		expect(text('cost')).toBe('134');
		expect(screen.getByText(/\(cost 103\)/)).toBeInTheDocument();
	});

	it('switches to squared distances and rejects bad input', async () => {
		render(Median);
		await fireEvent.click(screen.getByLabelText(/long walks cost extra/));
		expect(text('cost')).toBe('5,682');
		await type('Houses', '4, 500');
		expect(screen.getByRole('alert')).toBeInTheDocument();
	});
});

describe('/algos/exhaustive page', () => {
	it('finds the prices and looks at fewer choices with pruning', async () => {
		render(Exhaustive);
		expect(text('answer')).toMatch(/ = 310$/);
		const picked = text('answer')!.split(' = ')[0].split(' + ').map(Number);
		expect(picked.reduce((a, b) => a + b)).toBe(310);
		await type('Total', '313');
		expect(text('answer')).toBe('No prices add up to 313.');
		expect(text('unpruned')).toBe('4,095');
		expect(Number(text('pruned')!.replace(',', ''))).toBeLessThan(2000);
	});
});

describe('/algos/brackets page', () => {
	it('says what would finish the text, and where it goes wrong', async () => {
		render(Brackets);
		expect(text('verdict')).toContain('add })');
		await type('Text', '(a[1])');
		expect(text('verdict')).toContain('Every bracket is closed.');
		await type('Text', 'f(a[1)]');
		expect(screen.getByRole('alert').textContent).toBe('f(a[1)]\n     ^ expected ], found )');
	});
});

describe('/algos/sparse-grid page', () => {
	it('gives the same answer however far away the claims are', async () => {
		const { container } = render(SparseGrid);
		expect(text('contested')).toBe('8');
		expect(text('stored')).toBe('51');
		expect(text('dense')).toBe('98');
		await fireEvent.input(screen.getByLabelText(/squares from the post/), {
			target: { value: '9' }
		});
		expect(text('offset')).toBe('1,000,000,000');
		expect(text('contested')).toBe('8');
		expect(text('stored')).toBe('51');
		expect(text('dense')).toBe('1,000,000,021,000,000,098');
		expect(container.querySelectorAll('rect')).toHaveLength(51);
	});
});

describe('/algos/grid-lines page', () => {
	it('finds the pegs on the string and moves its ends', async () => {
		render(GridLines);
		expect(text('stride')).toBe('3, -2');
		expect(text('between')).toBe('3');
		expect(text('beyond')).toBe('5');
		await press('Peg 0, 0');
		await press('Peg 4, 4');
		expect(text('stride')).toBe('1, 1');
		expect(text('between')).toBe('5');
		expect(text('beyond')).toBe('10');
	});
});

describe('/algos/automata page', () => {
	it('settles the wall, and differs when stones are changed in place', async () => {
		render(Automata);
		expect(text('mossy')).toBe('173');
		expect(text('needed')).toBe('8');
		await press('One night');
		expect(text('mossy')).toBe('141');
		await press('Until it settles');
		expect(text('rounds')).toBe('8');
		expect(text('mossy')).toBe('118');
		await fireEvent.click(screen.getByLabelText(/change stones in place/));
		expect(text('mossy')).not.toBe('118');
		await press('Start again');
		expect(text('mossy')).toBe('173');
	});
});

describe('/algos/machine page', () => {
	it('steps and runs the countdown', async () => {
		render(MachinePage);
		await press('Step');
		await press('Step');
		expect(text('register-a')).toBe('5');
		expect(text('output')).toBe('5');
		await press('Run');
		expect(text('output')).toBe('5, 4, 3, 2, 1');
		expect(text('status')).toContain('halted, after 16 steps');
		expect(screen.getByRole('button', { name: 'Step' })).toBeDisabled();
	});

	it('waits for input and carries on when given it', async () => {
		render(MachinePage);
		await press('Multiply');
		await press('Run');
		expect(text('status')).toContain('waiting for input');
		await press('Give');
		await press('Run');
		await type('Input', '7');
		await press('Give');
		await press('Run');
		expect(text('output')).toBe('42');
	});

	it('reports a line it cannot read and recovers', async () => {
		render(MachinePage);
		await type('Program', 'set a 1\nhop a');
		expect(screen.getByRole('alert').textContent).toBe('line 2: unknown instruction "hop"');
		await press('Fibonacci');
		await press('Run');
		expect(text('output')).toBe('1, 1, 2, 3, 5, 8, 13, 21, 34, 55');
	});
});
