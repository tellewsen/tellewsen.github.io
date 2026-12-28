import { describe, it, expect } from 'vitest';
import { evaluate, parse, ParseError } from './parser.ts';

const failure = (text: string) => {
	try {
		parse(text);
	} catch (e) {
		if (e instanceof ParseError) return `${e.message} at ${e.position}`;
		throw e;
	}
	return 'parsed';
};

describe('parser', () => {
	it('parses a number', () => {
		expect(parse(' 42 ')).toEqual({ kind: 'number', value: 42 });
		expect(evaluate(parse('-3.5'))).toBe(-3.5);
	});

	it('builds a tree for nested calls', () => {
		expect(parse('sum(1, max(2, 3))')).toEqual({
			kind: 'call',
			name: 'sum',
			args: [
				{ kind: 'number', value: 1 },
				{
					kind: 'call',
					name: 'max',
					args: [
						{ kind: 'number', value: 2 },
						{ kind: 'number', value: 3 }
					]
				}
			]
		});
	});

	it('evaluates', () => {
		expect(evaluate(parse('sum(1, max(2, 3), product(4, min(5, 6)))'))).toBe(24);
		expect(evaluate(parse('product( sum(1,2) ,sum( 3 , 4 ) )'))).toBe(21);
		expect(evaluate(parse('min(7)'))).toBe(7);
	});

	it('says where it got stuck', () => {
		expect(failure('')).toBe('expected a number or a function at 0');
		expect(failure('sum(1, 2')).toBe('expected ")" at 8');
		expect(failure('sum(1,, 2)')).toBe('expected a number or a function at 6');
		expect(failure('sum 1')).toBe('expected "(" at 4');
		expect(failure('avg(1, 2)')).toBe('unknown function "avg" at 0');
		expect(failure('sum(1) 2')).toBe('expected the end at 7');
		expect(failure('sum()')).toBe('expected a number or a function at 4');
		expect(failure('toString(1)')).toBe('unknown function "to" at 0');
	});

	it('parses deep nesting', () => {
		const deep = 'max('.repeat(200) + '1' + ')'.repeat(200);
		expect(evaluate(parse(deep))).toBe(1);
	});
});
