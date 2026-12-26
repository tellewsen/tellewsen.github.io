import { describe, expect, it, vi } from 'vitest';
import { latestOnly } from './latestOnly.ts';

function deferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (error: unknown) => void;
	const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)));
	return { promise, resolve, reject };
}

function setup() {
	const calls: ReturnType<typeof deferred<string>>[] = [];
	const handlers = { busy: vi.fn(), done: vi.fn(), failed: vi.fn() };
	const request = latestOnly(() => {
		const call = deferred<string>();
		calls.push(call);
		return call.promise;
	}, handlers);
	return { calls, handlers, request };
}

describe('latestOnly', () => {
	it('delivers the answer and reports busy around it', async () => {
		const { calls, handlers, request } = setup();
		const finished = request();
		expect(handlers.busy).toHaveBeenLastCalledWith(true);
		calls[0].resolve('a');
		await finished;
		expect(handlers.done).toHaveBeenCalledExactlyOnceWith('a');
		expect(handlers.busy).toHaveBeenLastCalledWith(false);
	});

	it('drops an overtaken answer and computes once more, not once per request', async () => {
		const { calls, handlers, request } = setup();
		const finished = request();
		request();
		request();
		calls[0].resolve('stale');
		await vi.waitFor(() => expect(calls).toHaveLength(2));
		expect(handlers.done).not.toHaveBeenCalled();
		calls[1].resolve('fresh');
		await finished;
		expect(calls).toHaveLength(2);
		expect(handlers.done).toHaveBeenCalledExactlyOnceWith('fresh');
		expect(handlers.busy.mock.calls).toEqual([[true], [false]]);
	});

	it('reports a failure, and recovers on the next request', async () => {
		const { calls, handlers, request } = setup();
		const failing = request();
		calls[0].reject(new Error('boom'));
		await failing;
		expect(handlers.failed).toHaveBeenCalledExactlyOnceWith(new Error('boom'));

		const working = request();
		calls[1].resolve('ok');
		await working;
		expect(handlers.done).toHaveBeenCalledExactlyOnceWith('ok');
	});

	it('ignores the failure of an overtaken computation', async () => {
		const { calls, handlers, request } = setup();
		const finished = request();
		request();
		calls[0].reject(new Error('stale'));
		await vi.waitFor(() => expect(calls).toHaveLength(2));
		calls[1].resolve('fresh');
		await finished;
		expect(handlers.failed).not.toHaveBeenCalled();
		expect(handlers.done).toHaveBeenCalledExactlyOnceWith('fresh');
	});
});
