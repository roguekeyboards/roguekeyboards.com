# roguekeyboards.com

The website for Rogue Keyboards LLC, which runs [mykeebs](https://mykeebs.com). A
[SvelteKit](https://svelte.dev/docs/kit) site, prerendered with `adapter-static` and styled with
Tailwind v4, plus a small Cloudflare Worker in `src/worker/` for `/api/*`.

## Development

[mise](https://mise.jdx.dev) installs the Node version in `mise.toml`. The brand packages come from
GitHub Packages, so put a PAT with `read:packages` in `mise.local.toml` as `GITHUB_PACKAGES_TOKEN`.

```sh
npm install
npm run dev       # start dev server
npm run build     # prerender the whole site to /build
npm run check     # svelte-kit sync + svelte-check (typecheck)
npm run lint      # prettier --check . && eslint .
npm run format    # prettier --write .
npm run test      # vitest run (client and server projects)
```

`npm run dev` doesn't run the Worker. To use the API routes locally, serve the built site with it:

```sh
npm run build && npx wrangler dev
```

The request form needs Cloudflare's Turnstile
[test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) locally, because the
real widget only works on the live sites. Never deploy a build made with them. Build with
`VITE_TURNSTILE_SITEKEY=1x00000000000000000000AA npm run build`, and put
`TURNSTILE_SECRET=1x0000000000000000000000000000000AA` in `.dev.vars`, along with `TRELLO_KEY` and
`TRELLO_TOKEN`. Requests go to the test board.

The client tests run in Chromium through Playwright; run `npx playwright install chromium` once.

### The open/close button

A button in a private Discord channel opens and closes requests. Beta and production each have their own
Discord app, whose public key is in `wrangler.jsonc`. To set one up:

1. Set `DISCORD_OWNER_ID`, the Discord user who can use it, with `npx wrangler secret put`.
2. In the app's General Information, set the Interactions Endpoint URL to `/api/discord` on its site.
3. Post the button with the app's bot token: `DISCORD_BOT_TOKEN=... node scripts/post-discord-button.ts
beta` (or `production`).

A change can take a minute to reach the site.

## Workflow

`main` is protected: every change goes through a PR with a Conventional Commits title, merged by
squash, with signed commits. CI runs `Lint`, `Typecheck`, `Test`, `Build` and `PR Title` on every PR,
plus CodeQL. release-please keeps a release PR open from the commits on `main`, and Renovate keeps
dependencies current.

## Deploys

Merges to `main` deploy to https://beta.roguekeyboards.com through Cloudflare Workers Builds.
Releases deploy to https://roguekeyboards.com through `.github/workflows/deploy-prod.yml`.
`mise run deploy-dev` deploys the current branch to beta (needs `wrangler login`).

## License

The code is [MIT](LICENSE-MIT). The Rogue Keyboards and mykeebs brands, the written content, fonts and
third-party packages aren't; see [`LICENSE`](LICENSE).
