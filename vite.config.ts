import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { readFile } from 'node:fs/promises';
import { codeToHtml } from 'shiki';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * `import html from './file.ts?highlight'` gives the file's source as
 * syntax-highlighted HTML. Shiki runs here, at build time, so pages ship the
 * markup and none of the highlighter.
 */
function highlight(): Plugin {
	const suffix = '?highlight';
	return {
		name: 'highlight',
		enforce: 'pre',
		async load(id) {
			if (!id.endsWith(suffix)) return;
			const file = id.slice(0, -suffix.length);
			this.addWatchFile(file);
			const code = (await readFile(file, 'utf8')).trimEnd();
			const html = await codeToHtml(code, { lang: 'typescript', theme: 'github-dark-default' });
			return `export default ${JSON.stringify(html)};`;
		}
	};
}

export default defineConfig({
	plugins: [
		highlight(),
		sveltekit({
			preprocess: vitePreprocess(),
			adapter: adapter(),
			paths: {
				base: '' // Required for custom domain
			},
			appDir: 'internal' // This renames `_app` to `internal`
		})
	],
	resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
	test: {
		environment: 'node',
		setupFiles: ['./src/vitest-setup.ts'],
		passWithNoTests: true
	}
});
