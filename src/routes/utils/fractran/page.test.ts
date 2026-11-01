// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/svelte';
import Page from './+page.svelte';

async function stepTimes(n: number): Promise<void> {
	const btn = screen.getByRole('button', { name: 'Step' });
	for (let i = 0; i < n; i++) await fireEvent.click(btn);
}

describe('/utils/fractran page', () => {
	it('loads PRIMEGAME with start state 2', () => {
		render(Page);
		expect(screen.getByTestId('state').textContent).toBe('2');
		expect(screen.getByText('17/91')).toBeInTheDocument();
	});

	it('stepping PRIMEGAME 19 times outputs 2', async () => {
		render(Page);
		await stepTimes(19);
		expect(screen.getByTestId('state').textContent).toBe('2^2');
		expect(screen.getByTestId('output').textContent).toBe('2');
	});

	it('runs a text program and switches between numbers and text', async () => {
		render(Page);
		await fireEvent.click(screen.getByRole('button', { name: 'Blåbær!' }));
		await stepTimes(20);
		expect(screen.getByText('halted')).toBeInTheDocument();
		expect(screen.getByTestId('output').textContent).toBe('Blåbær!');
		await fireEvent.click(screen.getByRole('button', { name: 'Numbers' }));
		expect(screen.getByTestId('output').textContent).toBe('66, 108, 229, 98, 230, 114, 33');
	});

	it('runs user input', async () => {
		render(Page);
		await fireEvent.input(screen.getByLabelText('Fractions'), { target: { value: '3/2' } });
		await fireEvent.input(screen.getByLabelText('Start'), { target: { value: '2^2·3' } });
		await fireEvent.input(screen.getByLabelText('Output prime'), { target: { value: '3' } });
		await stepTimes(3);
		expect(screen.getByTestId('state').textContent).toBe('3^3');
		expect(screen.getByTestId('output').textContent).toBe('3');
		expect(screen.getByText('halted')).toBeInTheDocument();
	});

	it('print flag mode outputs the register while other primes are present', async () => {
		render(Page);
		await fireEvent.input(screen.getByLabelText('Fractions'), { target: { value: '3/5, 1/3' } });
		await fireEvent.input(screen.getByLabelText('Start'), { target: { value: '2^2 · 5 · 7' } });
		await fireEvent.input(screen.getByLabelText('Print flag'), { target: { value: '3' } });
		await stepTimes(3);
		expect(screen.getByTestId('output').textContent).toBe('2');
		expect(screen.getByText('halted')).toBeInTheDocument();
	});

	it('shows parse errors', async () => {
		render(Page);
		await fireEvent.input(screen.getByLabelText('Fractions'), { target: { value: '1/x' } });
		await fireEvent.click(screen.getByRole('button', { name: 'Step' }));
		expect(screen.getByRole('alert').textContent).toContain('"x"');
	});
});
