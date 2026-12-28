import { ALGOS, type Algo } from '#lib/algos.ts';
import type { Post } from '#lib/posts.ts';
import { UTILS } from '#lib/utils.ts';
import { base64Decode, base64Encode } from '#lib/tools/b64.ts';
import { parseIpRange } from '#lib/tools/cidr.ts';
import { parseDate } from '#lib/tools/date.ts';
import { decodeJwt } from '#lib/tools/jwt.ts';
import { generateUuid } from '#lib/tools/uuid.ts';
import { EASTER_EGGS } from './easterEggs.ts';
import {
	copyable,
	error,
	muted,
	plain,
	row,
	UsageError,
	type Line,
	type Output
} from './output.ts';
import { PROFILE, PROFILE_FILE } from './profile.ts';
import { sun } from './sunCommand.ts';

export type { Line, Output, Segment } from './output.ts';

interface Command {
	usage: string;
	desc: string;
	/** `arg` is everything after the command name, unquoted. Throw `UsageError` if it can't be used. */
	run: (arg: string, posts: Post[]) => Output | Promise<Output>;
	/** What Tab offers for the argument. */
	complete?: (posts: Post[]) => string[];
}

const SECTIONS = ['posts', 'utils', 'algos'];
/** Pages that open when their name is typed as a command. */
const PAGE_NAMES = [...UTILS.map((util) => util.name), ...ALGOS.map((algo) => algo.slug)];

const cleanPath = (path: string) => path.replace(/^~?\/+|^~$/, '').replace(/\/+$/, '');
const postPaths = (posts: Post[]) => posts.map((post) => `posts/${post.slug}`);

/** Site path for `posts/20261101`, `~/utils/qr`, `algos/buckets`, or a bare `20261101` / `qr`. */
function resolvePage(arg: string, posts: Post[]): string | null {
	const path = cleanPath(arg);
	if (path === '' || path === 'home') return '/';
	if (SECTIONS.includes(path)) return `/${path}`;
	for (const { slug } of posts) {
		if (path === slug || path === `posts/${slug}`) return `/posts/${slug}`;
	}
	for (const { name } of UTILS) {
		if (path === name || path === `utils/${name}`) return `/utils/${name}`;
	}
	for (const { slug } of ALGOS) {
		if (path === slug || path === `algos/${slug}`) return `/algos/${slug}`;
	}
	return null;
}

const postLine = (post: Post): Line => [
	{ text: `${post.date.slice(0, 10)}  `, kind: 'muted' },
	{ text: post.title, href: `/posts/${post.slug}` }
];
const utilLine = ({ name, desc }: (typeof UTILS)[number]): Line => [
	{ text: name, href: `/utils/${name}` },
	{ text: ' '.repeat(Math.max(1, 15 - name.length)) },
	{ text: desc, kind: 'desc' }
];

const algoLine = ({ slug, title }: Algo): Line => [
	{ text: slug, href: `/algos/${slug}` },
	{ text: ' '.repeat(Math.max(1, 15 - slug.length)) },
	{ text: title, kind: 'desc' }
];

function open(arg: string, posts: Post[]): Output {
	const page = resolvePage(arg, posts);
	if (!page) throw new Error(`no such page: ${arg}`);
	return { lines: [muted(`opening ${page}`)], navigate: page };
}

/** Throws `UsageError` unless the command was given an argument. */
function required(arg: string): string {
	if (!arg) throw new UsageError();
	return arg;
}

export const COMMANDS: Record<string, Command> = {
	help: {
		usage: 'help',
		desc: 'list commands',
		run: () => ({
			lines: [
				...Object.entries(COMMANDS).map(([name, { usage, desc }]): Line => [
					{ text: name, run: usage.includes('<') ? undefined : name, kind: 'key' },
					{ text: usage.slice(name.length).padEnd(27 - name.length) },
					{ text: desc, kind: 'desc' }
				]),
				muted('tab completes, ↑/↓ recall. Everything runs in your browser.'),
				muted('Not every command is on this list.')
			]
		})
	},
	ls: {
		usage: 'ls [posts|utils|algos]',
		desc: 'list pages',
		complete: () => SECTIONS,
		run: (arg, posts) => {
			switch (cleanPath(arg)) {
				case '':
					return {
						lines: [
							[{ text: 'posts/', run: 'ls posts' }],
							[{ text: 'utils/', run: 'ls utils' }],
							[{ text: 'algos/', run: 'ls algos' }],
							[{ text: PROFILE_FILE, run: `cat ${PROFILE_FILE}` }]
						]
					};
				case 'posts':
					return { lines: posts.map(postLine) };
				case 'utils':
					return { lines: UTILS.map(utilLine) };
				case 'algos':
					return { lines: ALGOS.map(algoLine) };
				default:
					throw new Error(`no such directory: ${arg}`);
			}
		}
	},
	open: {
		usage: 'open <page>',
		desc: 'go to a page (also: cd)',
		complete: (posts) => [
			...SECTIONS,
			...postPaths(posts),
			...UTILS.map((util) => `utils/${util.name}`),
			...ALGOS.map((algo) => `algos/${algo.slug}`)
		],
		run: open
	},
	cat: {
		usage: 'cat <file|post>',
		desc: 'print the profile or a post summary',
		complete: (posts) => [PROFILE_FILE, ...postPaths(posts)],
		run: (arg, posts) => {
			if (cleanPath(required(arg)) === PROFILE_FILE) return { lines: PROFILE };
			const page = resolvePage(arg, posts);
			const post = posts.find(({ slug }) => page === `/posts/${slug}`);
			if (!post) throw new Error(`no such file: ${arg}`);
			return { lines: [postLine(post), ...(post.summary ? [plain(post.summary)] : [])] };
		}
	},
	grep: {
		usage: 'grep <text>',
		desc: 'search posts, utils and algos',
		run: (arg, posts) => {
			const needle = required(arg).toLowerCase();
			const hit = (...texts: (string | undefined)[]) =>
				texts.some((text) => text?.toLowerCase().includes(needle));
			const lines = [
				...posts.filter((p) => hit(p.title, p.summary)).map(postLine),
				...UTILS.filter((u) => hit(u.name, u.desc)).map(utilLine),
				...ALGOS.filter((a) => hit(a.title, a.summary, ...a.tags)).map(algoLine)
			];
			return { lines: lines.length ? lines : [muted('no matches')] };
		}
	},
	uuid: {
		usage: 'uuid [count]',
		desc: 'random v4 UUIDs',
		run: (arg) => {
			const count = arg ? Number(arg) : 1;
			if (!Number.isInteger(count) || count < 1 || count > 100) {
				throw new Error('count must be 1–100');
			}
			return copyable(Array.from({ length: count }, generateUuid).join('\n'));
		}
	},
	b64: {
		usage: 'b64 [-d] <text>',
		desc: 'base64 encode, or decode with -d',
		run: (arg) => {
			const decode = /^-d(\s|$)/.test(arg);
			const text = required(decode ? unquote(arg.slice(2).trim()) : arg);
			if (!decode) return copyable(base64Encode(text));
			try {
				return copyable(base64Decode(text));
			} catch {
				throw new Error('not valid base64');
			}
		}
	},
	jwt: {
		usage: 'jwt <token>',
		desc: 'decode a JWT (signature not checked)',
		run: (arg) => {
			const { header, payload } = decodeJwt(required(arg));
			const out = copyable(JSON.stringify({ header, payload }, null, 2));
			const exp = typeof payload?.exp === 'number' ? new Date(payload.exp * 1000) : null;
			if (exp && !isNaN(exp.getTime())) {
				const expired = exp.getTime() <= Date.now();
				out.lines.push(
					expired ? error(`expired ${exp.toISOString()}`) : muted(`expires ${exp.toISOString()}`)
				);
			}
			return out;
		}
	},
	cidr: {
		usage: 'cidr <ip/prefix>',
		desc: 'network range, IPv4 or IPv6',
		run: (arg) => {
			const r = parseIpRange(required(arg));
			const lines = [row('network', `${r.network}/${r.cidr}`)];
			if (r.broadcast) lines.push(row('broadcast', r.broadcast));
			lines.push(row('first', r.firstUsable), row('last', r.lastUsable));
			if (r.usableCount !== undefined) lines.push(row('usable', String(r.usableCount)));
			return { lines };
		}
	},
	qr: {
		usage: 'qr <text>',
		desc: 'make a QR code',
		run: async (arg) => {
			const text = required(arg);
			const { default: QRCode } = await import('qrcode');
			const svg = await QRCode.toString(text, { type: 'svg', margin: 2 });
			return {
				lines: [],
				image: { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, alt: `QR code for ${text}` }
			};
		}
	},
	fnr: {
		usage: 'fnr <dd/mm/yyyy>',
		desc: 'a valid test fødselsnummer for a date',
		run: async (arg) => {
			const date = parseDate(arg);
			if (!date) throw new UsageError();
			const { getValidFnrs } = await import('#lib/tools/fnr.ts');
			const fnrs = getValidFnrs(date);
			if (!fnrs.length) throw new Error('the year must be 1854–2039');
			return copyable(fnrs[Math.floor(Math.random() * fnrs.length)]);
		}
	},
	sun: { usage: 'sun [lat lon]', desc: 'where the sun is now (default: Oslo)', run: sun },
	clear: { usage: 'clear', desc: 'clear the screen', run: () => ({ lines: [], clear: true }) }
};

/** Other names for a command. Completed by Tab, left out of `help`. */
const ALIASES: Record<string, string> = { cd: 'open' };

function findCommand(name: string): Command | null {
	const key = Object.hasOwn(ALIASES, name) ? ALIASES[name] : name;
	return Object.hasOwn(COMMANDS, key) ? COMMANDS[key] : null;
}

function unquote(text: string): string {
	const match = text.match(/^(["'])(.*)\1$/s);
	return match ? match[2] : text;
}

/** Runs one command line. Failures come back as an error line, never as a rejection. */
export async function execute(input: string, posts: Post[]): Promise<Output> {
	const [, name, rest] = input.trim().match(/^(\S*)\s*(.*)$/s)!;
	if (!name) return { lines: [] };
	const command = findCommand(name);
	try {
		if (command) return await command.run(unquote(rest), posts);
		if (Object.hasOwn(EASTER_EGGS, name)) return EASTER_EGGS[name](unquote(rest));
		// A page's own name opens it: utilities too big for a prompt, such as yatzy, and algos.
		if (!rest && PAGE_NAMES.includes(name)) return open(name, posts);
		return {
			lines: [
				[
					{ text: `command not found: ${name}. Try `, kind: 'error' },
					{ text: 'help', run: 'help' }
				]
			]
		};
	} catch (e) {
		const reason =
			e instanceof UsageError && command ? `usage: ${command.usage}` : (e as Error).message;
		return { lines: [error(`${name}: ${reason}`)] };
	}
}

/** Tab completion: the extended input, plus the candidates when it is ambiguous. */
export function complete(input: string, posts: Post[]): { input: string; options: string[] } {
	const [, head, word] = input.match(/^(.*?)(\S*)$/s)!;
	const name = head.trim();
	const pool = name
		? (findCommand(name)?.complete?.(posts) ?? [])
		: [
				...new Set([
					...Object.keys(COMMANDS),
					...Object.keys(ALIASES),
					...UTILS.map((util) => util.name),
					...ALGOS.map((algo) => algo.slug)
				])
			];
	const options = pool.filter((option) => option.startsWith(word));
	if (!options.length) return { input, options };
	if (options.length === 1) return { input: `${head}${options[0]} `, options: [] };
	let prefix = options[0];
	for (const option of options) {
		while (!option.startsWith(prefix)) prefix = prefix.slice(0, -1);
	}
	return { input: head + prefix, options };
}
