# Cloudflare Workers Hosting Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Serve ellewsen.no from a single Cloudflare Worker with static assets instead of GitHub Pages, so this repo can be made private.

**Architecture:** Today the separate Worker `ellewsen-curl` (route `ellewsen.no/*`) answers `curl` with a text banner and proxies every other request with `fetch(request)` to GitHub Pages, which serves the `gh-pages` branch. After the migration one Worker, deployed from this repo by Workers Builds on push to `main`, runs `worker.js` first on every request: `curl` gets the banner and everything else goes to `env.ASSETS.fetch(request)`, which serves the SvelteKit `build/` output.

**Tech Stack:** SvelteKit 2 with `@sveltejs/adapter-static` (output `build/`), pnpm, Vitest 4, Cloudflare Workers static assets, `wrangler`.

**Spec:** None. The requirements are the conversation of 2026-11-22: make `tellewsen.github.io` private without taking ellewsen.no offline. The reasoning is recorded in `~/secondbrain/privat/entities/github-account.md`.

## Global Constraints

- Work on a new branch `chore/cloudflare-workers` cut from `main`, **not** from `feat/mastermorphix`. That branch is unfinished and must not ship with this change.
- The site must stay reachable throughout. GitHub Pages keeps serving until the domain is switched in Task 3, and it stays enabled until Task 4 has verified the new Worker.
- Free plan only. Static asset requests are free and unlimited, but `run_worker_first: true` makes every request a Worker invocation, so all traffic counts against the 100,000 requests/day free quota. Ample for a personal site; revisit only if that limit is ever hit.
- Largest asset today: `internal/immutable/assets/yatzy_engine.*.data` at 8.1 MB, with 119 files in total. Both are well within the Workers asset limits (25 MiB per file, 20,000 files).
- Commit style `type(scope): description`; stage files by name; confirm before every `git push`.

## Review Focus

1. **Deep links and trailing slashes:** `/posts`, `/posts/`, `/utils/yatzy` must load the page, as they do on GitHub Pages. Adapter-static writes `posts.html`; the Workers default `html_handling: "auto-trailing-slash"` serves it. Verified by the smoke checks in Task 3.
2. **`curl` on a sub-path:** `curl https://ellewsen.no/posts` must still return the banner, as the current Worker does for every path. This is why `run_worker_first: true` and not a path list. Pinned by the worker test in Task 1.
3. **WASM and data files:** `/utils/yatzy` loads `.wasm` and an 8.1 MB `.data` file; a wrong MIME type or a failed load breaks the solver silently. Checked by hand in Task 3.
4. **`www.ellewsen.no`:** it resolves through Cloudflare today, so it must still work after the cutover. Task 3 attaches it.
5. **Unknown paths:** `/does-not-exist` must return 404, not 200 with the home page. This is the default `not_found_handling: "none"`; checked in Task 3.

---

### Task 1: Worker serves assets instead of proxying to GitHub Pages

**Files:**
- Modify: `worker.js` (the `fetch` handler and the header comment)
- Create: `worker.test.js` (repo root; Vitest's default include picks it up)
- Create: `wrangler.jsonc`
- Modify: `package.json` (scripts, devDependencies)
- Delete: `static/CNAME`

**Interfaces:**
- Produces: `export default { fetch(request: Request, env: { ASSETS: { fetch(req: Request): Promise<Response> } }): Promise<Response> }` in `worker.js`. Also exports `CURL_RESPONSE` (string) so the test can compare against it.
- Produces: Worker name `ellewsen-no`, asset binding `ASSETS`, used by Tasks 2 and 3.

- [ ] **Step 1: Branch from main**

```bash
git switch main && git pull --ff-only && git switch -c chore/cloudflare-workers
```

- [ ] **Step 2: Write the failing test** in `worker.test.js`

```js
import { describe, it, expect, vi } from 'vitest'
import worker, { CURL_RESPONSE } from './worker.js'

const env = () => ({ ASSETS: { fetch: vi.fn(async () => new Response('asset')) } })

describe('worker', () => {
	it('returns the text banner to curl on any path', async () => {
		const e = env()
		const res = await worker.fetch(new Request('https://ellewsen.no/posts', { headers: { 'User-Agent': 'curl/8.5.0' } }), e)
		expect(res.headers.get('Content-Type')).toBe('text/plain; charset=utf-8')
		expect(await res.text()).toBe(CURL_RESPONSE)
		expect(e.ASSETS.fetch).not.toHaveBeenCalled()
	})

	it('serves static assets to browsers', async () => {
		const e = env()
		const req = new Request('https://ellewsen.no/', { headers: { 'User-Agent': 'Mozilla/5.0' } })
		const res = await worker.fetch(req, e)
		expect(e.ASSETS.fetch).toHaveBeenCalledWith(req)
		expect(await res.text()).toBe('asset')
	})

	it('serves static assets when there is no User-Agent', async () => {
		const e = env()
		await worker.fetch(new Request('https://ellewsen.no/'), e)
		expect(e.ASSETS.fetch).toHaveBeenCalledOnce()
	})
})
```

- [ ] **Step 3: Run it to verify it fails**

Run: `pnpm test worker.test.js`
Expected: FAIL. `CURL_RESPONSE` is not exported, and the browser cases call the global `fetch` instead of `env.ASSETS.fetch`.

- [ ] **Step 4: Change `worker.js`**

Export `CURL_RESPONSE`. Change the handler to `async fetch(request, env)` and replace `return fetch(request)` with `return env.ASSETS.fetch(request)`. Rewrite the header comment: the Worker serves `build/` as static assets and is deployed by Workers Builds; drop the paste-into-dashboard steps.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `pnpm test`
Expected: all tests pass, the 3 new ones plus the existing suite.

- [ ] **Step 6: Add `wrangler.jsonc`**

```jsonc
{
	"name": "ellewsen-no",
	"main": "worker.js",
	"compatibility_date": "2026-11-01",
	"assets": {
		"directory": "./build",
		"binding": "ASSETS",
		// worker.js must see every request so curl gets the banner on any path
		"run_worker_first": true
	}
}
```

- [ ] **Step 7: Update `package.json` and delete `static/CNAME`**

`pnpm add -D wrangler && pnpm remove gh-pages`. Replace the `deploy` script with `"deploy": "pnpm build && wrangler deploy"`, so a manual deploy always rebuilds first. Delete `static/CNAME`, which only GitHub Pages reads.

- [ ] **Step 8: Verify locally**

Run: `pnpm build && pnpm exec wrangler dev`, then in another shell:
- `curl -s localhost:8787/posts | head -3` shows the ASCII banner
- `curl -s -A Mozilla -o /dev/null -w '%{http_code} %{content_type}\n' localhost:8787/posts` gives `200 text/html…`
- `curl -s -A Mozilla -o /dev/null -w '%{http_code}\n' localhost:8787/does-not-exist` gives `404`

- [ ] **Step 9: Commit**

```bash
git add worker.js worker.test.js wrangler.jsonc package.json pnpm-lock.yaml static/CNAME
git commit -m "feat(deploy): serve the site as Cloudflare Worker static assets"
```

### Task 2: Deploy to workers.dev through Workers Builds

Dashboard work; no code changes. The domain is not touched yet.

**Interfaces:**
- Consumes: `wrangler.jsonc` from Task 1 (Worker name `ellewsen-no`).
- Produces: a live `https://ellewsen-no.<account-subdomain>.workers.dev` used by Task 3.

- [ ] **Step 1: Push the branch** (confirm with the user first): `git push -u origin chore/cloudflare-workers`
- [ ] **Step 2: Connect the repo.** In the Cloudflare dashboard: Workers & Pages → Create → Import a repository → `tellewsen/tellewsen.github.io` (install the Cloudflare GitHub app with access to this repo only). Build command `pnpm test && pnpm build`, deploy command `npx wrangler deploy`. Set the production branch to `chore/cloudflare-workers` for now.
- [ ] **Step 3: Verify the build.** It finishes green in the dashboard, and the build log shows the test run passing.
- [ ] **Step 4: Smoke-test workers.dev.** Run the three curl checks from Task 1 Step 8 against the workers.dev URL. Then in a browser: the home page, `/posts`, one post, `/utils/yatzy` (the solver must load; the DevTools Network tab shows the `.wasm` as `application/wasm` and the `.data` as 200), `/utils/tenk` and `/utils/cube`.

### Task 3: Switch ellewsen.no and www to the new Worker

**Interfaces:**
- Consumes: the verified Worker from Task 2.
- Produces: ellewsen.no and www.ellewsen.no served by `ellewsen-no`.

- [ ] **Step 1: Record the rollback state.** Screenshot or note: the DNS records for `ellewsen.no` and `www` (the proxied records pointing at GitHub Pages), and the Workers route `ellewsen.no/*` → `ellewsen-curl`.
- [ ] **Step 2: Remove the old route** `ellewsen.no/*` → `ellewsen-curl`. Leave the `ellewsen-curl` Worker itself in place.
- [ ] **Step 3: Attach the custom domains.** On Worker `ellewsen-no` → Settings → Domains & Routes → add Custom domain `ellewsen.no`, then `www.ellewsen.no`. Accept the prompt to replace the existing DNS records.
- [ ] **Step 4: Verify production** within a few minutes:
- `curl -s https://ellewsen.no | head -3` and `curl -s https://ellewsen.no/posts | head -3` both show the banner
- `curl -sI -A Mozilla https://ellewsen.no` has no `via: 1.1 varnish` header (that header came from GitHub Pages)
- `curl -s -A Mozilla -o /dev/null -w '%{http_code}\n'` returns `200` for `https://www.ellewsen.no/` and `/posts`, and `404` for `/does-not-exist`
- In a browser, repeat Task 2 Step 4 on https://ellewsen.no

If anything fails, roll back: remove the custom domains, restore the DNS records from Step 1 and re-add the old route. GitHub Pages is still serving, so the site recovers immediately.

### Task 4: Make main the production branch and retire GitHub Pages

**Files:**
- Modify: `CLAUDE.md` (Commands, "Deploying", Architecture intro, Static assets, Key config)
- Modify: `README.md` (deployment section, if any)
- Delete: `cloudflare-setup.md` (the dashboard paste instructions are obsolete)

- [ ] **Step 1: Update the docs.** In `CLAUDE.md`: deploys now happen on push to `main` through Workers Builds (tests, then build, then `wrangler deploy`). `pnpm run deploy` is the manual path, and it rebuilds first. Use `run`, because plain `pnpm deploy` is pnpm's built-in workspace command and does not run the script. Remove the `static/CNAME` line, and note that `appDir: 'internal'` stays only for historical reasons. Describe the Worker: `worker.js` runs first on every request; curl gets the banner, everything else goes to the assets.
- [ ] **Step 2: Commit, merge and push** (confirm the push): commit as `docs: document Cloudflare Workers deploy`, merge `chore/cloudflare-workers` into `main`, push `main`.
- [ ] **Step 3: Set the production branch to `main`** in the Worker's build settings. Confirm a build of `main` deploys green and ellewsen.no still passes the Task 3 Step 4 checks.
- [ ] **Step 4: Rebase the open branches.** `feat/mastermorphix` and `feat/cube-solver` need rebasing onto `main` so they pick up the new deploy setup; until then their manual `gh-pages` deploy would point at a dead target.
- [ ] **Step 5: Retire GitHub Pages** (confirm each step with the user):
  - `gh api -X DELETE repos/tellewsen/tellewsen.github.io/pages`
  - `git push origin --delete gh-pages`
  - Delete the old `ellewsen-curl` Worker in the dashboard
- [ ] **Step 6: Make the repo private:** `gh repo edit tellewsen/tellewsen.github.io --visibility private`. Re-run the Task 3 Step 4 checks once more. Then mark the open item done in `~/secondbrain/privat/entities/github-account.md` and the `github-profile-curation` memory.
