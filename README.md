# ellewsen.no

Personal website. Built with SvelteKit, deployed to GitHub Pages via a custom domain.

## Stack

- [SvelteKit](https://kit.svelte.dev/) with `adapter-static` for full static prerendering
- [Vite](https://vitejs.dev/)
- TypeScript
- Hosted on GitHub Pages at [ellewsen.no](https://ellewsen.no)

## Project structure

```
src/
  app.html          # HTML shell, Google Fonts
  app.css           # Global design system (CSS variables, shared classes)
  lib/
    Nav.svelte      # Site navigation
    UtilPage.svelte # Shell shared by the pages under /utils
    tools/          # Pure logic behind the small utilities
  routes/
    +layout.svelte  # Shell wrapper, footer
    +page.svelte    # Homepage
    posts/(post)/   # Blog posts (one directory per post, YYYYMMDD)
    utils/          # Browser-based utility tools
```

## Development

```bash
pnpm install
pnpm dev
```

## Build & deploy

```bash
pnpm build       # Output to /build
pnpm preview     # Preview the build locally
pnpm run deploy  # Verify, build and push /build to GitHub Pages via gh-pages
```

### GitHub Pages deployment

The site is deployed to GitHub Pages using the `gh-pages` npm package. Running `pnpm run deploy` will verify, build and push the `/build` directory to the `gh-pages` branch on GitHub.

### Cloudflare Worker for curl

The site uses a Cloudflare Worker to serve a styled ASCII response when accessed via `curl`. See [cloudflare-setup.md](cloudflare-setup.md) for configuration details.

**Note:** The Worker at `worker.js` does not include hardcoded posts — it will always direct users to visit https://ellewsen.no/posts for the latest posts.

## Adding a post

Create a new directory under `src/routes/posts/(post)/YYYYMMDD/` with two files. The `(post)`
folder is a route group: it gives every post the same frame and does not show up in the URL, so
the post is served at `/posts/YYYYMMDD`.

**`+page.js`** — metadata (`summary` is optional):

```js
export const load = () => ({
	metadata: {
		title: 'Post title',
		date: '2026-01-01T12:00:00+01:00',
		summary: 'One line for the post index.'
	}
});
```

**`+page.svelte`** — the text, and nothing else. The title, date and `<article>` wrapper come from
`(post)/+layout.svelte`:

```svelte
<p>...</p>
```

The post index at `/posts` picks up new posts automatically via `import.meta.glob`.
