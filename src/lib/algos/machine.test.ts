import { describe, it, expect } from 'vitest';
import { createMachine, feed, parseProgram, ProgramError, run, step } from './machine.ts';

const execute = (source: string, inputs: number[] = []) => {
	const machine = createMachine(parseProgram(source), inputs);
	run(machine);
	return machine;
};

const COUNTDOWN = `
	set a 3
	out a      # 3, 2, 1
	sub a 1
	jnz a -2
`;

const MULTIPLY = `
	in a
	in b
	add c a    # add a to c, b times
	sub b 1
	jnz b -2
	out c
`;

describe('machine', () => {
	it('parses instructions, skipping comments and blank lines', () => {
		expect(parseProgram(COUNTDOWN)).toEqual([
			{ op: 'set', args: ['a', 3] },
			{ op: 'out', args: ['a'] },
			{ op: 'sub', args: ['a', 1] },
			{ op: 'jnz', args: ['a', -2] }
		]);
		expect(parseProgram('')).toEqual([]);
	});

	it('explains what is wrong with a program', () => {
		const error = (source: string) => {
			try {
				parseProgram(source);
			} catch (e) {
				if (e instanceof ProgramError) return e.message;
			}
			return null;
		};
		expect(error('set a 1\nhop a')).toBe('line 2: unknown instruction "hop"');
		expect(error('set a')).toBe('line 1: "set" takes 2 arguments');
		expect(error('set 5 a')).toBe('line 1: "5" is not a register');
		expect(error('add a x')).toBe('line 1: "x" is not a number or a register');
		expect(error('constructor a')).toBe('line 1: unknown instruction "constructor"');
	});

	it('loops with a jump', () => {
		const machine = execute(COUNTDOWN);
		expect(machine.outputs).toEqual([3, 2, 1]);
		expect(machine.status).toBe('halted');
	});

	it('runs one instruction at a time', () => {
		const machine = createMachine(parseProgram(COUNTDOWN));
		step(machine);
		expect(machine).toMatchObject({ pc: 1, registers: { a: 3 }, status: 'running' });
		step(machine);
		step(machine);
		step(machine);
		expect(machine).toMatchObject({ pc: 1, registers: { a: 2 }, outputs: [3] });
	});

	it('reads input', () => {
		expect(execute(MULTIPLY, [6, 7]).outputs).toEqual([42]);
	});

	it('waits when there is nothing to read, and carries on when fed', () => {
		const machine = execute(MULTIPLY, [6]);
		expect(machine).toMatchObject({ status: 'waiting', pc: 1, registers: { a: 6 } });
		expect(run(machine)).toBe(0);
		feed(machine, 7);
		run(machine);
		expect(machine).toMatchObject({ status: 'halted', outputs: [42] });
	});

	it('chains machines by feeding one the output of another', () => {
		const double = 'in a\nmul a 2\nout a\njnz a -3';
		const first = createMachine(parseProgram(double));
		const second = createMachine(parseProgram(double));
		const results = [];
		for (const value of [1, 5, 20]) {
			feed(first, value);
			run(first);
			feed(second, first.outputs.pop()!);
			run(second);
			results.push(second.outputs.pop());
		}
		expect(results).toEqual([4, 20, 80]);
		expect(second.status).toBe('waiting');
	});

	it('gives up on a program that never ends', () => {
		const machine = createMachine(parseProgram('set a 1\njnz a 0'));
		expect(run(machine, 500)).toBe(500);
		expect(machine.status).toBe('running');
	});

	it('halts when a jump leaves the program', () => {
		expect(execute('set a 1\njnz a -5').status).toBe('halted');
		expect(execute('set a 1\njnz a 9\nout a').outputs).toEqual([]);
	});
});
