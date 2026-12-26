import { loadPosts } from '#lib/posts.ts';
import type { PageServerLoad } from './$types';

// A server load, so the list is inlined in the HTML instead of fetching every post module.
export const load: PageServerLoad = async () => ({ posts: await loadPosts() });
