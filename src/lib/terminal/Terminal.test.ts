// @vitest-environment jsdom
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/svelte';
import Terminal from './Terminal.svelte';

const { goto } = vi.hoisted(() => ({ goto: vi.fn() }));
vi.mock('$app/navigation', () => ({ goto }));

const posts = [{ slug: '20261101', title: 'Fractions', date: '2026-11-01T10:00:00+01:00' }];
const prompt = () => screen.getByLabelText<HTMLInputElement>('Terminal command');

async function enter(command: string) {
	await fireEvent.input(prompt(), { target: { value: command } });
	await fireEvent.keyDown(prompt(), { key: 'Enter' });
}

describe('Terminal', () => {
	beforeEach(() => {
		goto.mockClear();
		render(Terminal, { posts });
	});

	it('starts with the profile and runs typed commands', async () => {
		expect(screen.getByText('"Andreas Ellewsen"')).toBeInTheDocument();
		await enter('ls posts');
		expect(await screen.findByRole('link', { name: 'Fractions' })).toHaveAttribute(
			'href',
			'/posts/20261101'
		);
		expect(prompt().value).toBe('');
	});

	it('navigates with open', async () => {
		await enter('open utils');
		await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/utils'));
	});

	it('recalls history and clears', async () => {
		await enter('b64 hi');
		await screen.findByText('aGk=');
		await fireEvent.keyDown(prompt(), { key: 'ArrowUp' });
		expect(prompt().value).toBe('b64 hi');
		await enter('clear');
		await vi.waitFor(() => expect(screen.queryByText('aGk=')).toBeNull());
	});

	it('completes on Tab', async () => {
		await fireEvent.input(prompt(), { target: { value: 'he' } });
		await fireEvent.keyDown(prompt(), { key: 'Tab' });
		expect(prompt().value).toBe('help ');
	});

	it('runs a hint on click', async () => {
		await fireEvent.click(screen.getByRole('button', { name: 'help' }));
		expect(await screen.findByText('list commands')).toBeInTheDocument();
	});
});
