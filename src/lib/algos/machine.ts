/**
 * A machine with four registers, a to d, and seven instructions:
 *
 *   set a 5     put a value in a register
 *   add a b     add a value or a register to a register; also sub, mul
 *   jnz a -2    if the register is not zero, jump that many lines
 *   in a        read the next input into a register
 *   out a       output a value or a register
 */
export interface Instruction {
	op: 'set' | 'add' | 'sub' | 'mul' | 'jnz' | 'in' | 'out';
	args: (string | number)[];
}

export interface Machine {
	program: Instruction[];
	/** The line about to be run. */
	pc: number;
	registers: Record<string, number>;
	inputs: number[];
	outputs: number[];
	/** `waiting` means the next line is `in` and there is nothing to read yet. */
	status: 'running' | 'waiting' | 'halted';
}

export class ProgramError extends Error {}

const REGISTERS = ['a', 'b', 'c', 'd'];
/** For each instruction, whether each argument must be a register. */
const SHAPES: Record<Instruction['op'], boolean[]> = {
	set: [true, false],
	add: [true, false],
	sub: [true, false],
	mul: [true, false],
	jnz: [true, false],
	in: [true],
	out: [false]
};

/** Reads a program, one instruction per line. Blank lines and `#` comments are skipped. */
export function parseProgram(text: string): Instruction[] {
	const program: Instruction[] = [];
	text.split('\n').forEach((line, i) => {
		const [op, ...words] = line.replace(/#.*/, '').trim().split(/\s+/);
		if (!op) return;
		const fail = (reason: string) => new ProgramError(`line ${i + 1}: ${reason}`);
		if (!Object.hasOwn(SHAPES, op)) throw fail(`unknown instruction "${op}"`);
		const shape = SHAPES[op as Instruction['op']];
		if (words.length !== shape.length) throw fail(`"${op}" takes ${shape.length} arguments`);
		const args = words.map((word, n) => {
			if (REGISTERS.includes(word)) return word;
			if (shape[n]) throw fail(`"${word}" is not a register`);
			if (!/^-?\d+$/.test(word)) throw fail(`"${word}" is not a number or a register`);
			return Number(word);
		});
		program.push({ op: op as Instruction['op'], args });
	});
	return program;
}

export function createMachine(program: Instruction[], inputs: number[] = []): Machine {
	return {
		program,
		pc: 0,
		registers: { a: 0, b: 0, c: 0, d: 0 },
		inputs: [...inputs],
		outputs: [],
		status: program.length ? 'running' : 'halted'
	};
}

/** Runs one instruction: fetch it, work out its arguments, do it, move on. */
export function step(machine: Machine): void {
	const { program, registers } = machine;
	if (machine.pc < 0 || machine.pc >= program.length) {
		machine.status = 'halted';
		return;
	}
	const { op, args } = program[machine.pc];
	const target = args[0] as string;
	const value = (arg: string | number) => (typeof arg === 'number' ? arg : registers[arg]);
	let jump = 1;

	if (op === 'set') registers[target] = value(args[1]);
	else if (op === 'add') registers[target] += value(args[1]);
	else if (op === 'sub') registers[target] -= value(args[1]);
	else if (op === 'mul') registers[target] *= value(args[1]);
	else if (op === 'jnz') jump = registers[target] !== 0 ? value(args[1]) : 1;
	else if (op === 'out') machine.outputs.push(value(args[0]));
	else if (machine.inputs.length) registers[target] = machine.inputs.shift()!;
	else {
		// Nothing to read: stay on this line until someone calls `feed`.
		machine.status = 'waiting';
		return;
	}

	machine.pc += jump;
	machine.status = machine.pc >= 0 && machine.pc < program.length ? 'running' : 'halted';
}

/** Runs until the machine halts, waits for input, or has taken `limit` steps. */
export function run(machine: Machine, limit = 100_000): number {
	let steps = 0;
	if (machine.status === 'waiting' && machine.inputs.length) machine.status = 'running';
	while (machine.status === 'running' && steps < limit) {
		step(machine);
		steps++;
	}
	return steps;
}

/** Hands a waiting machine a value, so that it can carry on. */
export function feed(machine: Machine, value: number): void {
	machine.inputs.push(value);
	if (machine.status === 'waiting') machine.status = 'running';
}
