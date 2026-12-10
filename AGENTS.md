# AGENTS.md

GraphQL API for a simple blog (posts, comments, users), a PoC. Node ESM + Express 5 + `graphql-http`; data comes from
JSONPlaceholder over REST. It compares four resolver styles. Two sample clients (React, Angular) call it. Not published to npm.

## Layout

- `src/server.js` starts the server; `src/app.js` builds the Express app (tests use it without a network); `src/config.js` reads env vars.
- `src/graphql/` schema and query depth limit; `src/resolvers/` the four resolver styles (`dataloader` is the default).
- `src/upstream.js` is the only code that calls the REST service.
- `test/` Vitest tests. `.github/workflows/` CI (`ci.yml`) and CodeQL (`codeql.yml`). `docs/adr/` decisions.

## Commands

- `npm ci` install (needs Node >= 22; npm version is pinned in `packageManager`)
- `npm run check` lint + prettier check + tests (what CI runs); also `npm run lint`, `npm run format`, `npm test`
- `npm start` run on port 8080; `npm run dev` same with `node --watch`
- Docker: `docker build -t poc-graphql-simple-blog .`

## Conventions

- Every dependency in `package.json` is an exact version. Do not add `^`, `~` or `*`. `.npmrc` sets `save-exact`.
- `.npmrc` has `ignore-scripts=true`: no dependency lifecycle scripts run. Do not add scripts that depend on them.
- `.npmrc` also has `min-release-age=3`, `engine-strict=true`, `audit-level=high`.
- GitHub Actions are pinned by full commit SHA with a `# vX.Y.Z` comment. The Docker base image is pinned by digest.
- Dependabot commits start with the `⬆️` prefix. Config is read from environment variables only (`.env.example`).

## Do not

- Loosen pins, change the package manager (npm stays), or commit secrets or `.env` files.
- Serve GraphiQL again or allow wildcard CORS without discussing it (see `docs/adr/`).
- Add deploy jobs or secrets to the workflows.
