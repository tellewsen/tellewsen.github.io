// FRACTRAN interpreter. The state n is kept as a vector of prime exponents
// (the "registers") over every prime that appears in the program, the start
// value or the output prime. n * (a/b) is an integer exactly when b's
// exponents fit inside n's (with a/b in lowest terms), so a step is a few
// integer comparisons instead of BigInt multiplication.

/** Prime -> exponent. */
export type Factors = Map<bigint, number>;

export interface Fraction {
	num: Factors;
	den: Factors;
}

interface CompiledFraction {
	/** [register, amount] that must be available and are consumed. */
	need: [number, number][];
	/** [register, amount] that are added. */
	gain: [number, number][];
}

export interface Machine {
	primes: bigint[];
	fractions: CompiledFraction[];
	regs: number[];
	/** Number of registers with a non-zero exponent; makes the output check O(1). */
	nonZero: number;
	outputReg: number;
	/** Register of the print-flag prime, or -1 for the pure-power output rule. */
	flagReg: number;
	steps: number;
	/** Index of the fraction applied on the last step, or -1. */
	lastFired: number;
	halted: boolean;
	outputs: number[];
}

export class FractranError extends Error {}

/** Trial division gives up past this divisor; FRACTRAN programs use small primes. */
const MAX_TRIAL_DIVISOR = 10_000_000n;

const PRIMEGAME_SOURCE =
	'17/91, 78/85, 19/51, 23/38, 29/33, 77/29, 95/23, 77/19, 1/17, 11/13, 13/11, 15/14, 15/2, 55/1';

export function factorize(n: bigint): Factors {
	if (n < 1n) throw new FractranError(`${n} is not a positive integer`);
	const out: Factors = new Map();
	let rest = n;
	for (let d = 2n; d * d <= rest; d += d === 2n ? 1n : 2n) {
		if (d > MAX_TRIAL_DIVISOR) {
			throw new FractranError(`${n} has a prime factor too large to find by trial division`);
		}
		while (rest % d === 0n) {
			out.set(d, (out.get(d) ?? 0) + 1);
			rest /= d;
		}
	}
	if (rest > 1n) out.set(rest, (out.get(rest) ?? 0) + 1);
	return out;
}

export function isPrime(n: bigint): boolean {
	if (n < 2n) return false;
	const f = factorize(n);
	return f.size === 1 && f.get(n) === 1;
}

function addFactors(into: Factors, from: Factors, times: number): void {
	for (const [p, e] of from) into.set(p, (into.get(p) ?? 0) + e * times);
}

/**
 * Parse a positive integer, written either plainly (`72`) or as a product of
 * powers (`2^3 * 3^2`, `2^3·3^2`).
 */
export function parseNumber(src: string): Factors {
	const text = src.replace(/\s+/g, '');
	if (text === '') throw new FractranError('Missing number');
	const out: Factors = new Map();
	for (const part of text.split(/[*·×]/)) {
		const m = /^(\d+)(?:\^(\d+))?$/.exec(part);
		if (!m) throw new FractranError(`Can't read "${part}" as a number`);
		const base = BigInt(m[1]);
		const exp = m[2] === undefined ? 1 : Number(m[2]);
		if (base === 0n) throw new FractranError('Numbers must be positive, not 0');
		addFactors(out, factorize(base), exp);
	}
	for (const [p, e] of out) if (e === 0) out.delete(p);
	return out;
}

/**
 * Parse a list of fractions separated by commas, spaces or newlines. `#`
 * starts a comment. Fractions are reduced to lowest terms, as FRACTRAN's
 * "n * f is an integer" rule assumes.
 */
export function parseProgram(src: string): Fraction[] {
	const text = src
		.replace(/#.*$/gm, '')
		// Glue operators to their operands so the remaining whitespace only separates fractions.
		.replace(/\s*([/^*·×])\s*/g, '$1')
		.trim();
	if (text === '') throw new FractranError('The program has no fractions');
	return text.split(/[\s,]+/).map((token) => {
		const parts = token.split('/');
		if (parts.length > 2) throw new FractranError(`Can't read "${token}" as a fraction`);
		const num = parseNumber(parts[0]);
		const den = parts.length === 2 ? parseNumber(parts[1]) : new Map<bigint, number>();
		for (const [p, e] of den) {
			const common = Math.min(e, num.get(p) ?? 0);
			if (common === 0) continue;
			den.set(p, e - common);
			num.set(p, (num.get(p) ?? 0) - common);
			if (den.get(p) === 0) den.delete(p);
			if (num.get(p) === 0) num.delete(p);
		}
		return { num, den };
	});
}

export function createMachine(
	program: Fraction[],
	start: Factors,
	outputPrime: bigint,
	flagPrime: bigint | null = null
): Machine {
	if (!isPrime(outputPrime)) throw new FractranError(`Output prime ${outputPrime} is not prime`);
	if (flagPrime !== null) {
		if (!isPrime(flagPrime)) throw new FractranError(`Print flag ${flagPrime} is not prime`);
		if (flagPrime === outputPrime) {
			throw new FractranError('The print flag must differ from the output prime');
		}
	}
	const primeSet = new Set<bigint>([outputPrime, ...start.keys()]);
	if (flagPrime !== null) primeSet.add(flagPrime);
	for (const f of program) for (const p of [...f.num.keys(), ...f.den.keys()]) primeSet.add(p);
	const primes = [...primeSet].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
	const index = new Map(primes.map((p, i) => [p, i]));
	const toRegs = (f: Factors): [number, number][] =>
		[...f].map(([p, e]): [number, number] => [index.get(p)!, e]);

	const regs = primes.map((p) => start.get(p) ?? 0);
	return {
		primes,
		fractions: program.map((f) => ({ need: toRegs(f.den), gain: toRegs(f.num) })),
		regs,
		nonZero: regs.filter((e) => e > 0).length,
		outputReg: index.get(outputPrime)!,
		flagReg: flagPrime === null ? -1 : index.get(flagPrime)!,
		steps: 0,
		lastFired: -1,
		halted: false,
		outputs: []
	};
}

function applies(regs: number[], f: CompiledFraction): boolean {
	for (const [r, e] of f.need) if (regs[r] < e) return false;
	return true;
}

/** Apply one fraction. Returns false (and marks the machine halted) if none applies. */
export function step(m: Machine): boolean {
	if (m.halted) return false;
	const regs = m.regs;
	const i = m.fractions.findIndex((f) => applies(regs, f));
	if (i === -1) {
		m.halted = true;
		return false;
	}
	const f = m.fractions[i];
	for (const [r, e] of f.need) {
		regs[r] -= e;
		if (regs[r] === 0) m.nonZero--;
	}
	for (const [r, e] of f.gain) {
		if (regs[r] === 0) m.nonZero++;
		regs[r] += e;
	}
	m.steps++;
	m.lastFired = i;
	// Two output rules; the start state never counts for either.
	// Print flag: every state containing the flag prime emits the output
	// register (which may be 0). Programs keep the flag for one step only.
	// Pure power (Conway's PRIMEGAME): a state exactly p^k, k >= 1, emits k.
	if (m.flagReg >= 0) {
		if (regs[m.flagReg] > 0) m.outputs.push(regs[m.outputReg]);
	} else if (m.nonZero === 1 && regs[m.outputReg] > 0) {
		m.outputs.push(regs[m.outputReg]);
	}
	return true;
}

/** Run until halted or `maxSteps` more steps are done. Returns the steps taken. */
export function run(m: Machine, maxSteps: number): number {
	let done = 0;
	while (done < maxSteps && step(m)) done++;
	return done;
}

export function stateFactors(m: Machine): Factors {
	const out: Factors = new Map();
	m.primes.forEach((p, i) => {
		if (m.regs[i] > 0) out.set(p, m.regs[i]);
	});
	return out;
}

export function factorsValue(f: Factors): bigint {
	let n = 1n;
	for (const [p, e] of f) n *= p ** BigInt(e);
	return n;
}

/** `2^3 · 3 · 7`, or `1` for the empty product. */
export function formatFactors(f: Factors): string {
	if (f.size === 0) return '1';
	return [...f]
		.sort(([a], [b]) => (a < b ? -1 : 1))
		.map(([p, e]) => (e === 1 ? `${p}` : `${p}^${e}`))
		.join(' · ');
}

const MAX_CODE_POINT = 0x10ffff;
const REPLACEMENT_CHAR = '�';

function isSurrogate(n: number): boolean {
	return n >= 0xd800 && n <= 0xdfff;
}

/** Read each output number as a Unicode code point; invalid ones become U+FFFD. */
export function toText(outputs: number[]): string {
	return outputs
		.map((n) => (n > MAX_CODE_POINT || isSurrogate(n) ? REPLACEMENT_CHAR : String.fromCodePoint(n)))
		.join('');
}

function oddPrimes(count: number): bigint[] {
	const out: bigint[] = [];
	for (let n = 3n; out.length < count; n += 2n) if (isPrime(n)) out.push(n);
	return out;
}

/**
 * Build a program that prints `text`, one code point per output. A state 2^c
 * carries no other information, so what follows it is fixed by c alone: a
 * repeated character would loop forever, hence the characters must be distinct.
 *
 * Start at p0. Each p_i becomes 2^c_{i+1} (prints c_{i+1}); each 2^c_i becomes
 * p_i. The 2-power fractions are listed by descending exponent so 2^c picks
 * the one for exactly c. The last character becomes 1, where nothing applies.
 */
export function messageProgram(text: string): { source: string; start: string } {
	const codes = [...text].map((ch) => ch.codePointAt(0)!);
	if (codes.length === 0) throw new FractranError('Empty message');
	if (new Set(codes).size !== codes.length) {
		throw new FractranError('Every character in the message must be different');
	}
	const p = oddPrimes(codes.length);
	const emit = codes.map((c, i) => `2^${c}/${p[i]}`);
	const next = codes
		.map((c, i) => ({ c, f: `${i + 1 < codes.length ? p[i + 1] : 1}/2^${c}` }))
		.sort((a, b) => b.c - a.c)
		.map(({ f }) => f);
	return { source: [...emit, ...next].join(', '), start: `${p[0]}` };
}

export interface Preset {
	name: string;
	description: string;
	source: string;
	start: string;
	outputPrime: string;
	/** Print-flag prime, or '' for the pure-power rule. */
	flagPrime: string;
	textMode: boolean;
}

const BLABAER = messageProgram('Blåbær!');

export const PRESETS: Preset[] = [
	{
		name: 'PRIMEGAME',
		description: "Conway's prime generator: the powers of 2 it reaches have prime exponents.",
		source: PRIMEGAME_SOURCE,
		start: '2',
		outputPrime: '2',
		flagPrime: '',
		textMode: false
	},
	{
		name: 'Addition',
		description: '3/2 moves register 2 into register 3: 2^a · 3^b ends at 3^(a+b).',
		source: '3/2',
		start: '2^4 · 3^3',
		outputPrime: '3',
		flagPrime: '',
		textMode: false
	},
	{
		name: 'Blåbær!',
		description:
			'Prints text, one Unicode code point per power of 2. Characters must be distinct, since a state 2^c always leads the same way.',
		source: BLABAER.source,
		start: BLABAER.start,
		outputPrime: '2',
		flagPrime: '',
		textMode: true
	}
];
