import { loadPosts } from '#lib/posts.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => ({ posts: await loadPosts() });
