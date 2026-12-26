export type PostMetadata = {
	title: string;
	date: string;
	summary?: string;
};

export type Post = PostMetadata & {
	slug: string;
};

/** Discovers every post directory, newest first. */
export async function loadPosts(): Promise<Post[]> {
	const modules = import.meta.glob('/src/routes/posts/(post)/*/+page.js');

	const posts: Post[] = await Promise.all(
		Object.entries(modules).map(async ([path, resolver]) => {
			const slug = path.split('/').at(-2)!; // '/src/routes/posts/(post)/20250715/+page.js' => '20250715'
			const mod = (await resolver()) as { load: () => { metadata: PostMetadata } };
			const { metadata } = mod.load();
			return { slug, ...metadata };
		})
	);

	return posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}
