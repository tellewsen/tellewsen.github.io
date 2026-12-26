// @vitest-environment jsdom
// The small single-purpose pages: one smoke test each for the path a visitor takes.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import B64 from './b64/+page.svelte';
import Cidr from './cidr/+page.svelte';
import Fnr from './fnr/+page.svelte';
import Jwt from './jwt/+page.svelte';
import Uuid from './uuid/+page.svelte';

describe('/utils/b64 page', () => {
	it('encodes, then decodes back', async () => {
		render(B64);
		const input = screen.getByPlaceholderText('Enter your text here...');
		await fireEvent.input(input, { target: { value: 'blåbær' } });
		await fireEvent.click(screen.getByRole('button', { name: 'Run' }));
		expect(screen.getByDisplayValue('YmzDpWLDpnI=')).toBeInTheDocument();

		await fireEvent.click(screen.getByLabelText('Decode'));
		await fireEvent.input(input, { target: { value: 'Ymzlw6ViwYZy!' } });
		await fireEvent.click(screen.getByRole('button', { name: 'Run' }));
		expect(screen.getByText('Invalid input for decoding.')).toBeInTheDocument();
	});
});

describe('/utils/cidr page', () => {
	it('shows the default range, and follows the input', async () => {
		render(Cidr);
		expect(screen.getByText('192.168.1.255')).toBeInTheDocument();
		const input = screen.getByLabelText(/IP\/CIDR/);
		await fireEvent.input(input, { target: { value: '2001:db8::/64' } });
		expect(screen.getByText(/2001:db8::ffff:ffff:ffff:ffff/)).toBeInTheDocument();
		await fireEvent.input(input, { target: { value: '300.1.1.1/8' } });
		expect(screen.getByText('Invalid input')).toBeInTheDocument();
		await fireEvent.input(input, { target: { value: '10.0.0.1' } });
		expect(screen.queryByText('Invalid input')).not.toBeInTheDocument();
	});
});

describe('/utils/fnr page', () => {
	it('lists the numbers for a typed birth date', async () => {
		const { container } = render(Fnr);
		expect(container.querySelectorAll('td')).toHaveLength(0);
		await fireEvent.input(screen.getByLabelText('Birth date'), { target: { value: '01/02/1990' } });
		expect(container.querySelectorAll('td')).toHaveLength(334);
		expect(screen.getByText('01029000073')).toBeInTheDocument();
	});

	it('fills in a date that has numbers', async () => {
		const { container } = render(Fnr);
		await fireEvent.click(screen.getByRole('button', { name: 'Random' }));
		expect(container.querySelectorAll('td').length).toBeGreaterThan(0);
	});
});

describe('/utils/jwt page', () => {
	it('decodes a token and reports a broken one', async () => {
		render(Jwt);
		const part = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '');
		const input = screen.getByPlaceholderText('Paste your JWT here...');
		await fireEvent.input(input, {
			target: { value: `${part({ alg: 'none' })}.${part({ sub: 'me' })}.x` }
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Decode' }));
		expect(screen.getByText(/"sub": "me"/)).toBeInTheDocument();

		await fireEvent.input(input, { target: { value: 'abc' } });
		await fireEvent.click(screen.getByRole('button', { name: 'Decode' }));
		expect(screen.getByText(/must have 3 parts/)).toBeInTheDocument();
		expect(screen.queryByText(/"sub": "me"/)).not.toBeInTheDocument();
	});
});

describe('/utils/uuid page', () => {
	it('generates the requested number and copies one', async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
		render(Uuid);
		await fireEvent.input(screen.getByRole('spinbutton'), { target: { value: '3' } });
		await fireEvent.click(screen.getByLabelText('Use uppercase'));
		await fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
		const copyButtons = screen.getAllByRole('button', { name: 'Copy' });
		expect(copyButtons).toHaveLength(3);

		await fireEvent.click(copyButtons[1]);
		expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
		expect(writeText).toHaveBeenCalledExactlyOnceWith(
			expect.stringMatching(/^[\dA-F]{8}-[\dA-F]{4}-4[\dA-F]{3}-[89AB][\dA-F]{3}-[\dA-F]{12}$/)
		);
		vi.unstubAllGlobals();
	});
});
