# poc-graphql-simple-blog

A proof of concept of a simple blog **GraphQL API** (posts, comments, users). It uses
[JSONPlaceholder](https://jsonplaceholder.typicode.com) as its data store (REST, fake, writes are not persisted)
and compares four ways of writing resolvers. Two sample clients talk to it:

| Repo                                                                                                                     | What                       | Dev port | Endpoint                             |
| ------------------------------------------------------------------------------------------------------------------------ | -------------------------- | -------- | ------------------------------------ |
| this one                                                                                                                 | GraphQL API (Node/Express) | 8080     | `POST http://localhost:8080/graphql` |
| [poc-graphql-simple-blog-client-react-apollo](https://github.com/pcmnac/poc-graphql-simple-blog-client-react-apollo)     | React + Apollo Client      | 3000     | calls the API above                  |
| [poc-graphql-simple-blog-client-angular-apollo](https://github.com/pcmnac/poc-graphql-simple-blog-client-angular-apollo) | Angular + Apollo Angular   | 4200     | calls the API above                  |

## Running the three together

Requirements: Node.js >= 22 and npm. Use three terminals:

```sh
# 1. API, http://localhost:8080/graphql
git clone https://github.com/pcmnac/poc-graphql-simple-blog.git && cd poc-graphql-simple-blog
npm ci && npm start

# 2. React client, http://localhost:3000
git clone https://github.com/pcmnac/poc-graphql-simple-blog-client-react-apollo.git && cd poc-graphql-simple-blog-client-react-apollo
npm ci && npm start

# 3. Angular client, http://localhost:4200
git clone https://github.com/pcmnac/poc-graphql-simple-blog-client-angular-apollo.git && cd poc-graphql-simple-blog-client-angular-apollo
npm ci && npm start
```

The clients default to `http://localhost:8080/graphql`. The API only answers browser requests from the origins in
`CORS_ORIGINS` (default: the two client dev ports above), so if you move a client to another port, add its origin there.

## Usage

```sh
npm ci
npm start    # node src/server.js, port 8080
npm run dev  # same, restarting on file changes (node --watch)
```

```sh
curl -s localhost:8080/graphql -H 'content-type: application/json' \
  -d '{"query":"{ post(id: 3) { title author { name address { city } } comments { name } } }"}'
```

Sample queries:

```graphql
query getPost {
  hello
  post(id: 3) {
    id
    title
    body
    author {
      name
      address {
        street
        suite
        city
        zipcode
        geo {
          lat
          lng
        }
      }
    }
    comments {
      name
      email
      post {
        id
      }
    }
  }
}

query getUsers {
  hello
  users {
    id
    name
    nombre: name
    username
    posts {
      id
      title
      author {
        id
        name
      }
    }
  }
}

mutation addComment($comment: CommentInput!) {
  addComment(postId: 1, comment: $comment) {
    id
    name
  }
}
```

The schema is in [`src/graphql/schema.js`](./src/graphql/schema.js): `hello`, `posts`, `post(id)`, `users`, and the mutations
`addComment` and `removeComment` (JSONPlaceholder accepts writes but does not store them).

**GraphiQL is not served any more.** `express-graphql`, which bundled it, is unmaintained; the API now uses
`graphql-http`, which only serves the endpoint. Use any GraphQL client (Apollo Sandbox, Insomnia, curl) against
`http://localhost:8080/graphql`; introspection is on outside production.

## Configuration

All settings are environment variables, all optional; see [`.env.example`](./.env.example) for the full list with defaults
(Node does not read `.env` by itself: `node --env-file=.env src/server.js`).

| Variable                          | Default                                       | Purpose                                                     |
| --------------------------------- | --------------------------------------------- | ----------------------------------------------------------- |
| `PORT`                            | `8080`                                        | Listening port                                              |
| `UPSTREAM_API_URL`                | `https://jsonplaceholder.typicode.com`        | REST data store (`API` is still accepted as the old name)   |
| `CORS_ORIGINS`                    | `http://localhost:3000,http://localhost:4200` | Allowed browser origins (no wildcard)                       |
| `NODE_ENV`                        | `development`                                 | `production` turns introspection off and uses combined logs |
| `RESOLVER`                        | `dataloader`                                  | `dataloader`, `spread`, `class` or `ad-hoc`                 |
| `MAX_QUERY_DEPTH` / `MAX_BODY_KB` | `10` / `100`                                  | Query depth and request body limits                         |
| `RATE_LIMIT_PER_MINUTE`           | `120`                                         | Per client IP; `0` disables                                 |

## Architecture and decisions

- `src/server.js` loads and validates the config and starts the server (graceful shutdown on SIGINT/SIGTERM);
  `src/app.js` builds the Express app, so tests can use it without a network.
- `src/resolvers/` holds the four resolver styles the PoC compares: **ad-hoc** (inline closures), **class-based**,
  **spread** (object factories using object spread) and **spread + DataLoader** (the default; it batches `/users?id=..&id=..`
  style calls and gets a fresh set of loaders per request). `ad-hoc` and `class` only implement `posts` and `post`, as before.
- `src/upstream.js` is the only place that talks to the REST service (native `fetch`, timeout, generic `UPSTREAM_ERROR` to
  clients, details only in the log).
- Hardening at the GraphQL boundary: input types come from the schema (`Int!`), comment text is validated and trimmed,
  upstream URLs are built with `URLSearchParams`, query depth is limited (the schema is cyclic: `Post.comments.post.comments...`),
  introspection is off in production, request bodies are capped, unexpected errors are masked, `helmet` headers and a rate limit are on.
- There is no authentication: the data is public fake data and the mutations only reach JSONPlaceholder, which discards them.
  Put the API behind your own auth before pointing it at a real store.
- Docker: `docker build -t poc-graphql-simple-blog . && docker run -p 8080:8080 poc-graphql-simple-blog` (base image pinned by digest, runs as `node`).
  `Procfile` (`web: npm start`) is kept for Heroku-style platforms.

## Scripts

`npm run lint`, `npm run format` / `format:check`, `npm test` (Vitest), `npm run check` (lint + format check + tests; what CI runs).

## Supply-chain protections

- **No dependency install scripts.** `ignore-scripts=true` in `.npmrc`; nothing here needs one.
- **Exact versions, no ranges.** `save-exact=true`; every `dependencies`/`devDependencies` entry is exact. The lockfile is committed and CI installs with `npm ci`.
- **3-day quarantine.** `min-release-age=3` (days) in `.npmrc`: npm refuses versions published less than 3 days ago.
- **Engines enforced.** `engine-strict=true` with `"engines": {"node": ">=22.0.0"}`; `packageManager` pins the npm version.
- **GitHub Actions pinned by SHA** (`uses: owner/repo@<sha> # vX.Y.Z`), `contents: read` permissions, CodeQL and dependency review on pull requests. The Docker base image is pinned by digest.
- **Dependabot** (`.github/dependabot.yml`) bumps everything weekly with a 3-day cooldown.
- `npm audit` runs in CI and fails on high or critical advisories (`audit-level=high`).

## Documentation

[AGENTS.md](./AGENTS.md) (for coding agents), [docs/adr](./docs/adr/README.md) (decisions), [CONTRIBUTING.md](./CONTRIBUTING.md).

## Security

See [SECURITY.md](./SECURITY.md).

## License

MIT, see [LICENSE](./LICENSE). The license text also keeps the notice of Jason Miller, the holder named in the original
LICENSE file of this repository.
