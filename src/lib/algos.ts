/** An Advent of Code puzzle a technique was used on, and my solution to it. */
export interface Puzzle {
	year: number;
	day: number;
	/** Path of the solution in the adventofcode repo. */
	file: string;
}

/** The subjects a page can be filed under, in the order they are always listed. */
export const TAGS = [
	'counting',
	'simulation',
	'number theory',
	'sequences',
	'ranges',
	'sorting',
	'geometry',
	'grids',
	'graphs',
	'parsing',
	'search'
] as const;
export type Tag = (typeof TAGS)[number];

export interface Algo {
	/** Route name: the page lives at /algos/<slug>. */
	slug: string;
	title: string;
	summary: string;
	tags: Tag[];
	seenIn: Puzzle[];
}

const PAGES: Algo[] = [
	{
		slug: 'buckets',
		title: 'Count buckets, not items',
		summary:
			'When a population grows too fast to store, but every member is in one of a few states, keep one count per state.',
		tags: ['counting', 'simulation'],
		seenIn: [
			{ year: 2021, day: 6, file: 'python/2021/6/6.py' },
			{ year: 2021, day: 14, file: 'python/2021/14/14.py' },
			{ year: 2020, day: 10, file: 'python/2020/10/10.py' },
			{ year: 2023, day: 4, file: 'python/2023/4/main.py' },
			{ year: 2025, day: 7, file: 'python/2025/7.py' }
		]
	},
	{
		slug: 'congruences',
		title: 'Sieving congruences',
		summary:
			'Finding the first moment several repeating things line up, without trying every moment on the way.',
		tags: ['number theory'],
		seenIn: [{ year: 2020, day: 13, file: 'python/2020/13/13.py' }]
	},
	{
		slug: 'cycles',
		title: 'Cycles and the least common multiple',
		summary:
			'Anything with finitely many states must repeat. Find the period once, and a billion steps cost no more than a few.',
		tags: ['simulation', 'number theory'],
		seenIn: [
			{ year: 2018, day: 1, file: 'python/2018/1.py' },
			{ year: 2020, day: 8, file: 'python/2020/8/8.py' },
			{ year: 2023, day: 8, file: 'python/2023/8/main.py' },
			{ year: 2024, day: 6, file: 'python/2024/6.py' }
		]
	},
	{
		slug: 'intervals',
		title: 'Merging intervals',
		summary:
			'Turning a pile of overlapping ranges into a short sorted list that is easy to count and to search.',
		tags: ['ranges', 'sorting'],
		seenIn: [
			{ year: 2022, day: 4, file: 'python/2022/4.py' },
			{ year: 2023, day: 5, file: 'python/2023/5/main.py' },
			{ year: 2025, day: 5, file: 'python/2025/5.py' }
		]
	},
	{
		slug: 'differences',
		title: 'Finite differences',
		summary:
			'Continuing a sequence of numbers by looking at the gaps between them, and the gaps between the gaps.',
		tags: ['sequences'],
		seenIn: [{ year: 2023, day: 9, file: 'python/2023/9/main.py' }]
	},
	{
		slug: 'rotation',
		title: 'Turning with complex numbers',
		summary:
			'A direction on a grid is a complex number, and a quarter turn is a multiplication by i. No table of directions needed.',
		tags: ['geometry', 'grids'],
		seenIn: [
			{ year: 2019, day: 11, file: 'python/2019/11/11.py' },
			{ year: 2020, day: 12, file: 'python/2020/12/12.py' },
			{ year: 2024, day: 6, file: 'python/2024/6.py' }
		]
	},
	{
		slug: 'flood-fill',
		title: 'Flood fill',
		summary:
			'Finding everything connected to a starting point, and with it the separate regions of a grid.',
		tags: ['grids', 'graphs'],
		seenIn: [
			{ year: 2019, day: 6, file: 'python/2019/6/6.py' },
			{ year: 2020, day: 7, file: 'python/2020/7/7.py' },
			{ year: 2021, day: 9, file: 'python/2021/9/9.py' }
		]
	},
	{
		slug: 'shortest-path',
		title: 'Shortest path with a priority queue',
		summary:
			"Dijkstra's algorithm: the cheapest route when steps have different costs, by always extending the cheapest route found so far.",
		tags: ['grids', 'graphs', 'search'],
		seenIn: [{ year: 2021, day: 15, file: 'python/2021/15/15.py' }]
	},
	{
		slug: 'parsing',
		title: 'Recursive descent parsing',
		summary:
			'Reading nested input with one function per grammar rule and a cursor that only moves forward.',
		tags: ['parsing'],
		seenIn: [{ year: 2021, day: 16, file: 'python/2021/16/16.py' }]
	},
	{
		slug: 'sliding-window',
		title: 'Sliding windows',
		summary:
			'Answering a question about every run of neighbouring values by updating the last answer instead of starting over.',
		tags: ['sequences'],
		seenIn: [
			{ year: 2020, day: 9, file: 'python/2020/9/9.py' },
			{ year: 2021, day: 1, file: 'python/2021/1/solve.py' },
			{ year: 2022, day: 6, file: 'python/2022/6.py' }
		]
	},
	{
		slug: 'largest-digits',
		title: 'Keeping the largest digits',
		summary:
			'Making the biggest number from some of the digits you are given, in one pass, by throwing out small digits when a bigger one arrives.',
		tags: ['sequences', 'search'],
		seenIn: [{ year: 2025, day: 3, file: 'python/2025/3.py' }]
	},
	{
		slug: 'sort-keys',
		title: 'Sorting by a key',
		summary:
			'Putting things in a complicated order by giving each a short list of values that an ordinary comparison already gets right.',
		tags: ['sorting'],
		seenIn: [{ year: 2023, day: 7, file: 'python/2023/7/main.py' }]
	},
	{
		slug: 'median',
		title: 'The median is the best meeting point',
		summary:
			'Where to meet so that the total distance is as small as possible, and why the answer changes when long trips cost extra.',
		tags: ['geometry', 'search'],
		seenIn: [{ year: 2021, day: 7, file: 'python/2021/7/7.py' }]
	},
	{
		slug: 'exhaustive',
		title: 'Trying every combination',
		summary:
			'Searching all the ways of making a series of choices, and cutting off the ones that can no longer work.',
		tags: ['search'],
		seenIn: [
			{ year: 2019, day: 2, file: 'python/2019/2/2.py' },
			{ year: 2019, day: 7, file: 'python/2019/7/7.py' },
			{ year: 2021, day: 12, file: 'python/2021/12/12.py' },
			{ year: 2021, day: 17, file: 'python/2021/17/17.py' },
			{ year: 2024, day: 7, file: 'python/2024/7.py' }
		]
	},
	{
		slug: 'brackets',
		title: 'Matching brackets with a stack',
		summary:
			'Checking that things are closed in the reverse of the order they were opened, and finding the first place they are not.',
		tags: ['parsing'],
		seenIn: [
			{ year: 2021, day: 10, file: 'python/2021/10/10.py' },
			{ year: 2022, day: 5, file: 'python/2022/5.py' }
		]
	},
	{
		slug: 'sparse-grid',
		title: 'Store the points, not the grid',
		summary:
			'When a grid is mostly empty, huge, or has no known edges, keep a map from coordinates to values instead of rows and columns.',
		tags: ['grids'],
		seenIn: [
			{ year: 2018, day: 3, file: 'python/2018/3.py' },
			{ year: 2019, day: 3, file: 'python/2019/3/3.py' },
			{ year: 2021, day: 5, file: 'python/2021/5/5.py' },
			{ year: 2021, day: 13, file: 'python/2021/13/13.py' },
			{ year: 2021, day: 20, file: 'python/2021/20/solve.py' }
		]
	},
	{
		slug: 'grid-lines',
		title: 'Walking a line on a grid',
		summary:
			'Finding every grid point on a line between two points, at any slope, with one division.',
		tags: ['number theory', 'geometry', 'grids'],
		seenIn: [
			{ year: 2021, day: 5, file: 'python/2021/5/5.py' },
			{ year: 2024, day: 8, file: 'python/2024/8.py' }
		]
	},
	{
		slug: 'automata',
		title: 'Stepping a whole grid at once',
		summary:
			'Simulating a grid where every square changes according to its neighbours, without letting half-finished changes leak into the round.',
		tags: ['simulation', 'grids'],
		seenIn: [
			{ year: 2020, day: 11, file: 'python/2020/11/11.py' },
			{ year: 2021, day: 11, file: 'python/2021/11/11.py' },
			{ year: 2021, day: 20, file: 'python/2021/20/solve.py' },
			{ year: 2025, day: 4, file: 'python/2025/4.py' }
		]
	},
	{
		slug: 'machine',
		title: 'A small virtual machine',
		summary:
			'Running a program written for a made-up computer: a line counter, a few registers, and a loop that can be paused.',
		tags: ['simulation', 'parsing'],
		seenIn: [
			{ year: 2019, day: 2, file: 'python/2019/2/2.py' },
			{ year: 2019, day: 5, file: 'python/2019/5/5.py' },
			{ year: 2019, day: 7, file: 'python/2019/7/7.py' },
			{ year: 2019, day: 9, file: 'python/2019/9/9.py' },
			{ year: 2019, day: 11, file: 'python/2019/11/11.py' },
			{ year: 2019, day: 13, file: 'python/2019/13/13.py' },
			{ year: 2020, day: 8, file: 'python/2020/8/8.py' }
		]
	}
];

/**
 * Every page under /algos, in the order the index shows them. Tags are put in
 * the order of `TAGS` and puzzles oldest first, however they were written above.
 */
export const ALGOS: Algo[] = PAGES.map((algo) => ({
	...algo,
	tags: algo.tags.toSorted((a, b) => TAGS.indexOf(a) - TAGS.indexOf(b)),
	seenIn: algo.seenIn.toSorted((a, b) => a.year - b.year || a.day - b.day)
}));

export const puzzleUrl = ({ year, day }: Puzzle) => `https://adventofcode.com/${year}/day/${day}`;
export const solutionUrl = ({ file }: Puzzle) =>
	`https://github.com/tellewsen/adventofcode/blob/master/${file}`;
