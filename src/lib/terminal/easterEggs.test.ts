import { describe, it, expect } from 'vitest';
import { COMMANDS, complete, execute, type Output } from './commands.ts';
import { EASTER_EGGS, moon } from './easterEggs.ts';
import { UTILS } from '#lib/utils.ts';

const text = (out: Output) => out.lines.map((l) => l.map((s) => s.text).join('')).join('\n');

describe('easter eggs', () => {
	it('all run, and never shadow or get shadowed by a real command', async () => {
		for (const name of Object.keys(EASTER_EGGS)) {
			expect(Object.hasOwn(COMMANDS, name)).toBe(false);
			expect(UTILS.some((util) => util.name === name)).toBe(false);
			expect(text(await execute(name, []))).not.toContain('command not found');
		}
	});

	it('stay hidden from help and tab completion', async () => {
		expect(text(await execute('help', []))).not.toMatch(/cowsay|sudo|xyzzy/);
		expect(complete('cows', []).options).toEqual([]);
	});

	it('knows its xkcd', async () => {
		expect(text(await execute('make me a sandwich', []))).toBe('What? Make it yourself.');
		expect(text(await execute('sudo make me a sandwich', []))).toBe('Okay.');
	});

	it('wraps what the cow says into an even bubble', async () => {
		const { art } = await execute(`cowsay ${'moo '.repeat(20)}${'o'.repeat(70)}`, []);
		const bubble = art!.text.split('\n').filter((line) => line.startsWith('|'));
		expect(bubble.length).toBeGreaterThan(3);
		expect(new Set(bubble.map((line) => line.length)).size).toBe(1);
	});

	it('gets known moons right', () => {
		// Total lunar eclipse and total solar eclipse: exactly full and new.
		expect(text(moon(new Date('2025-03-14T06:55Z')))).toContain('full moon, about');
		expect(text(moon(new Date('2024-04-08T18:21Z')))).toContain('new moon, about');
		expect(text(moon(new Date('1999-08-11T11:08Z')))).toContain('new moon, about');
	});
});
