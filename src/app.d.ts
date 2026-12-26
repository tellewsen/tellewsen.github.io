// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { PostMetadata } from '#lib/posts.ts';

declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		interface PageData {
			/** Set by a post's `load`; read by the posts layout. */
			metadata?: PostMetadata;
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
