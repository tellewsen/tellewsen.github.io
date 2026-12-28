/** A number, or a function applied to one or more expressions. */
export type Expression =
	{ kind: 'number'; value: number } | { kind: 'call'; name: string; args: Expression[] };

export class ParseError extends Error {
	/** Index in the text where parsing could not go on. */
	position: number;

	constructor(message: string, position: number) {
		super(message);
		this.position = position;
	}
}

export const FUNCTIONS: Record<string, (args: number[]) => number> = {
	sum: (args) => args.reduce((a, b) => a + b),
	product: (args) => args.reduce((a, b) => a * b),
	min: (args) => Math.min(...args),
	max: (args) => Math.max(...args)
};

/**
 * Parses text such as `sum(1, max(2, 3))`. The grammar has two rules, and
 * there is one function for each:
 *
 *   expression = number | name "(" arguments ")"
 *   arguments  = expression { "," expression }
 */
export function parse(text: string): Expression {
	// The cursor: everything before it has been read.
	let at = 0;

	/** Reads what `pattern` matches at the cursor, after skipping spaces, or returns null. */
	function take(pattern: RegExp): string | null {
		while (/\s/.test(text[at] ?? '')) at++;
		pattern.lastIndex = at;
		const match = pattern.exec(text)?.[0] ?? null;
		if (match !== null) at += match.length;
		return match;
	}

	function expression(): Expression {
		const number = take(/-?\d+(\.\d+)?/y);
		if (number !== null) return { kind: 'number', value: Number(number) };
		const name = take(/[a-z]+/y);
		if (name === null) throw new ParseError('expected a number or a function', at);
		if (!Object.hasOwn(FUNCTIONS, name)) {
			throw new ParseError(`unknown function "${name}"`, at - name.length);
		}
		if (take(/\(/y) === null) throw new ParseError('expected "("', at);
		const args = argumentList();
		if (take(/\)/y) === null) throw new ParseError('expected ")"', at);
		return { kind: 'call', name, args };
	}

	function argumentList(): Expression[] {
		const args = [expression()];
		while (take(/,/y) !== null) args.push(expression());
		return args;
	}

	const result = expression();
	if (take(/$/y) === null) throw new ParseError('expected the end', at);
	return result;
}

/** The value of an expression: a second walk down the same tree shape. */
export function evaluate(expression: Expression): number {
	if (expression.kind === 'number') return expression.value;
	return FUNCTIONS[expression.name](expression.args.map(evaluate));
}
