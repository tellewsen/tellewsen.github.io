/**
 * Depth-first search through everything that can be built one choice at a
 * time. `expand` lists the ways to take a partial answer one choice further;
 * returning none of them is how a dead end is cut off. Finished answers are
 * yielded as they are found, so the caller can stop at the first.
 */
export function* search<S>(
	start: S,
	expand: (partial: S) => Iterable<S>,
	isFinished: (partial: S) => boolean
): Generator<S> {
	// Newest first: one line of choices is followed to its end before the next.
	const todo = [start];
	while (todo.length) {
		const partial = todo.pop()!;
		if (isFinished(partial)) yield partial;
		else todo.push(...[...expand(partial)].reverse());
	}
}
