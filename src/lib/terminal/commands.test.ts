import { describe, it, expect } from 'vitest';
import { complete, execute, type Output } from './commands.ts';

const posts = [
	{ slug: '20261101', title: 'Programs made of fractions', date: '2026-11-01T10:00:00+01:00' },
	{ slug: '20230702', title: 'Hello', date: '2023-07-02T10:00:00+02:00', summary: 'First post' }
];
const run = (input: string) => execute(input, posts);
const text = (out: Output) =>
	out.lines.map((line) => line.map((segment) => segment.text).join('')).join('\n');

describe('execute', () => {
	it.each([
		['open posts/20261101', '/posts/20261101'],
		['cd ~/utils/', '/utils'],
		['cd', '/'],
		['cd ~', '/'],
		['open qr', '/utils/qr'],
		['yatzy', '/utils/yatzy']
	])('%s navigates to %s', async (input, path) => {
		expect((await run(input)).navigate).toBe(path);
	});

	it('lists and searches posts', async () => {
		expect(text(await run('ls posts'))).toContain('2026-11-01  Programs made of fractions');
		expect(text(await run('grep "FIRST POST"'))).toBe('2023-07-02  Hello');
		expect(text(await run('grep zzz'))).toBe('no matches');
	});

	it('round-trips unicode through b64', async () => {
		const encoded = (await run('b64 "blå  bær"')).copy!;
		expect((await run(`b64 -d ${encoded}`)).copy).toBe('blå  bær');
		expect(text(await run('b64 -d %%%'))).toBe('b64: not valid base64');
	});

	it('generates uuids', async () => {
		const uuids = (await run('uuid 3')).copy!.split('\n');
		expect(uuids).toHaveLength(3);
		for (const uuid of uuids) {
			expect(uuid).toMatch(/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
		}
		expect(text(await run('uuid 1000'))).toContain('1–100');
	});

	it('computes IPv4 and IPv6 ranges and rejects bad addresses', async () => {
		const v4 = text(await run('cidr 192.168.1.10/24'));
		expect(v4).toContain('192.168.1.255');
		expect(v4).toMatch(/usable +254/);
		expect(text(await run('cidr 2001:db8::/64'))).toContain('2001:db8::ffff:ffff:ffff:ffff');
		for (const bad of ['foo/24', '300.1.1.1/8', '1.2.3.4/33', '1.2.3.4', ':::/64']) {
			expect(text(await run(`cidr ${bad}`))).toMatch(/^cidr: /);
		}
	});

	it('decodes a JWT and flags expiry', async () => {
		const part = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '');
		const out = await run(`jwt ${part({ alg: 'none' })}.${part({ sub: 'me', exp: 1 })}.x`);
		expect(text(out)).toContain('"sub": "me"');
		expect(text(out)).toContain('expired 1970-01-01');
		expect(text(await run('jwt abc'))).toContain('must have 3 parts');
	});

	it('generates an fnr for the given date', async () => {
		expect((await run('fnr 01/02/1990')).copy).toMatch(/^010290\d{5}$/);
		expect(text(await run('fnr 31/02/1990'))).toContain('usage');
	});

	it('makes a QR code', async () => {
		expect((await run('qr hello')).image?.src).toMatch(/^data:image\/svg\+xml,/);
	});

	it('reports the sun, and validates coordinates', async () => {
		expect(text(await run('sun'))).toContain('Oslo');
		expect(text(await run('sun 0 0'))).toMatch(/day length +12h/);
		expect(text(await run('sun 100 0'))).toContain('usage');
		expect(text(await run('sun 10'))).toContain('usage');
	});

	it('reports unknown commands, including Object.prototype names', async () => {
		expect(text(await run('constructor'))).toContain('command not found');
	});
});

describe('complete', () => {
	it('completes commands and paths', () => {
		expect(complete('he', posts).input).toBe('help ');
		expect(complete('open utils/ya', posts).input).toBe('open utils/yatzy ');
		expect(complete('cat pr', posts).input).toBe('cat profile.json ');
	});

	it('extends to the common prefix and lists what is left', () => {
		const result = complete('open posts/', posts);
		expect(result.input).toBe('open posts/202');
		expect(result.options).toHaveLength(2);
	});

	it('leaves free text alone', () => {
		expect(complete('b64 he', posts)).toEqual({ input: 'b64 he', options: [] });
	});
});

describe('algos', () => {
	it('lists, finds and opens technique pages', async () => {
		expect(text(await run('ls'))).toContain('algos/');
		expect(text(await run('ls algos'))).toContain('buckets        Count buckets, not items');
		expect(text(await run('grep sieving'))).toBe('congruences    Sieving congruences');
		expect((await run('open algos/buckets')).navigate).toBe('/algos/buckets');
		expect((await run('cd algos')).navigate).toBe('/algos');
		expect((await run('congruences')).navigate).toBe('/algos/congruences');
	});

	it('completes their paths', () => {
		expect(complete('open algos/bu', posts).input).toBe('open algos/buckets ');
		expect(complete('ls a', posts).input).toBe('ls algos ');
	});
});
