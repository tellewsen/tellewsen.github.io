import { describe, it, expect } from 'vitest';
import { check } from './brackets.ts';

describe('brackets', () => {
	it('accepts nesting, sequences and other characters', () => {
		for (const text of ['', 'abc', '()', '([]{})', 'f(a[1], {b: (2)})', '()[]{}']) {
			expect(check(text)).toEqual({ ok: true, missing: '' });
		}
	});

	it('says what is still open, newest first', () => {
		expect(check('f(a[1], {b: (2')).toEqual({ ok: true, missing: ')})' });
		expect(check('((')).toEqual({ ok: true, missing: '))' });
	});

	it('stops at the first bracket that closes the wrong thing', () => {
		expect(check('(]')).toEqual({ ok: false, position: 1, found: ']', expected: ')' });
		expect(check('{[()]) }')).toEqual({ ok: false, position: 5, found: ')', expected: '}' });
		expect(check('a) (')).toEqual({ ok: false, position: 1, found: ')', expected: null });
	});

	it('does not confuse crossed pairs with nested ones', () => {
		expect(check('([)]')).toMatchObject({ ok: false, position: 2 });
	});

	it('handles depth that recursion would not', () => {
		const deep = '('.repeat(100000);
		expect(check(deep + ')'.repeat(100000))).toEqual({ ok: true, missing: '' });
		expect(check(deep)).toMatchObject({ ok: true });
	});
});
