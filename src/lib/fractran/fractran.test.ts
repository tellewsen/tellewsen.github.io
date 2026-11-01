import { describe, it, expect } from 'vitest';
import {
	createMachine,
	factorize,
	factorsValue,
	formatFactors,
	FractranError,
	messageProgram,
	parseNumber,
	parseProgram,
	PRESETS,
	run,
	stateFactors,
	step,
	toText
} from './fractran.ts';

function machineFor(
	source: string,
	start: string,
	outputPrime = 2n,
	flagPrime: bigint | null = null
) {
	return createMachine(parseProgram(source), parseNumber(start), outputPrime, flagPrime);
}

function preset(name: string) {
	const p = PRESETS.find((x) => x.name === name)!;
	return machineFor(
		p.source,
		p.start,
		BigInt(p.outputPrime),
		p.flagPrime === '' ? null : BigInt(p.flagPrime)
	);
}

describe('parsing', () => {
	it('factorizes', () => {
		expect(formatFactors(factorize(360n))).toBe('2^3 · 3^2 · 5');
		expect(formatFactors(factorize(1n))).toBe('1');
		expect(formatFactors(factorize(97n))).toBe('97');
	});

	it('reads plain numbers and products of powers', () => {
		expect(factorsValue(parseNumber('72'))).toBe(72n);
		expect(factorsValue(parseNumber('2^3 * 3^2'))).toBe(72n);
		expect(factorsValue(parseNumber('2^3·3^2'))).toBe(72n);
		expect(factorsValue(parseNumber('2^100'))).toBe(2n ** 100n);
	});

	it('reads very large plain decimals', () => {
		const n = 2n ** 300n * 3n ** 200n * 97n;
		expect(formatFactors(parseNumber(n.toString()))).toBe('2^300 · 3^200 · 97');
	});

	it('rejects bad numbers', () => {
		expect(() => parseNumber('0')).toThrow(FractranError);
		expect(() => parseNumber('abc')).toThrow(FractranError);
		expect(() => parseNumber('')).toThrow(FractranError);
	});

	it('splits on commas, spaces and newlines and skips comments', () => {
		const a = parseProgram('17/91, 78/85\n19/51 # a comment\n23 / 38');
		expect(a.map((f) => `${factorsValue(f.num)}/${factorsValue(f.den)}`)).toEqual([
			'17/91',
			'78/85',
			'19/51',
			'23/38'
		]);
	});

	it('treats a bare integer as n/1 and reduces to lowest terms', () => {
		const [whole, reduced] = parseProgram('55, 4/6');
		expect(factorsValue(whole.num)).toBe(55n);
		expect(whole.den.size).toBe(0);
		expect(factorsValue(reduced.num)).toBe(2n);
		expect(factorsValue(reduced.den)).toBe(3n);
	});

	it('rejects an empty program and malformed fractions', () => {
		expect(() => parseProgram('  # nothing ')).toThrow(FractranError);
		expect(() => parseProgram('1/2/3')).toThrow(FractranError);
	});

	it('rejects a non-prime output prime', () => {
		expect(() => machineFor('3/2', '2', 4n)).toThrow(FractranError);
	});

	it('rejects a non-prime print flag, or one equal to the output prime', () => {
		expect(() => machineFor('3/2', '2', 2n, 9n)).toThrow(FractranError);
		expect(() => machineFor('3/2', '2', 2n, 2n)).toThrow(FractranError);
	});
});

describe('running', () => {
	it('uses the first fraction whose product is an integer', () => {
		// 2 * (3/2) = 3, while 5/7 doesn't apply to 2.
		const m = machineFor('5/7, 3/2', '2');
		expect(step(m)).toBe(true);
		expect(m.lastFired).toBe(1);
		expect(formatFactors(stateFactors(m))).toBe('3');
	});

	it('uses the integer rule for unreduced input: 4/6 applies to 3', () => {
		const m = machineFor('4/6', '3');
		step(m);
		expect(factorsValue(stateFactors(m))).toBe(2n);
	});

	it('halts when no fraction applies', () => {
		const m = preset('Addition');
		run(m, 1000);
		expect(m.halted).toBe(true);
		expect(m.steps).toBe(4);
		expect(formatFactors(stateFactors(m))).toBe('3^7');
		expect(m.outputs).toEqual([7]);
	});

	it('respects the step budget', () => {
		const m = preset('PRIMEGAME');
		expect(run(m, 50)).toBe(50);
		expect(m.steps).toBe(50);
		expect(m.halted).toBe(false);
	});

	it('PRIMEGAME emits the primes in order', () => {
		const m = preset('PRIMEGAME');
		while (m.outputs.length < 8 && m.steps < 1_000_000) run(m, 10_000);
		expect(m.outputs.slice(0, 8)).toEqual([2, 3, 5, 7, 11, 13, 17, 19]);
	});

	it('PRIMEGAME reaches 2^2 after 19 steps', () => {
		const m = preset('PRIMEGAME');
		while (m.outputs.length === 0) step(m);
		expect(m.steps).toBe(19);
	});

	it('does not count the start state as output', () => {
		const m = machineFor('3/5', '2^5');
		run(m, 10);
		expect(m.outputs).toEqual([]);
	});
});

describe('text', () => {
	it('reads outputs as Unicode code points', () => {
		expect(toText([72, 248, 0x1f600])).toBe('Hø😀');
		expect(toText([0xd800, 0x110000])).toBe('��');
	});

	it('messageProgram builds a program that prints the message', () => {
		const { source, start } = messageProgram('Blåbær!');
		const m = machineFor(source, start);
		run(m, 1000);
		expect(m.halted).toBe(true);
		expect(toText(m.outputs)).toBe('Blåbær!');
	});

	it('messageProgram refuses repeated characters', () => {
		expect(() => messageProgram('hello')).toThrow(FractranError);
	});
});

describe('print flag', () => {
	it('outputs the output register whenever the flag prime is present, other registers or not', () => {
		// 2^2·5·7 -> 2^2·3·7 (flag: prints 2) -> 2^2·7 -> halt.
		const m = machineFor('3/5, 1/3', '2^2 · 5 · 7', 2n, 3n);
		run(m, 100);
		expect(m.halted).toBe(true);
		expect(m.outputs).toEqual([2]);
	});

	it('can output 0', () => {
		const m = machineFor('3/5, 1/3', '5', 2n, 3n);
		run(m, 100);
		expect(m.outputs).toEqual([0]);
	});

	it('ignores pure powers of the output prime in flag mode', () => {
		const m = machineFor('2/3', '3', 2n, 5n);
		run(m, 100);
		expect(m.outputs).toEqual([]);
	});

	it('prints the same value twice', () => {
		// 5·7 -> 2·3·7 (prints 1) -> 7 -> 2·3 (prints 1) -> 1.
		const m = machineFor('1/6, 6/5, 6/7', '5 · 7', 2n, 3n);
		run(m, 100);
		expect(m.halted).toBe(true);
		expect(m.outputs).toEqual([1, 1]);
	});

	it('a flag that stays up while clearing prints a countdown', () => {
		// Reusing the flag as the clear-loop state raises it on every pass.
		const m = machineFor('5/6, 3/5, 7/3, 22/91, 3/287, 7/11', '7 · 13^3 · 41', 2n, 3n);
		run(m, 1000);
		expect(m.outputs).toEqual([3, 2, 1, 0]);
	});
});
