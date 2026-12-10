# 0002: Replace express-graphql with graphql-http and drop GraphiQL

- Status: Accepted
- Date: 2026-12-09

## Context

The API used `express-graphql`, which is unmaintained (see README) and bundled GraphiQL. The rewrite also moved to Express 5 and graphql 17.

## Decision

Use `graphql-http`, which only serves the endpoint. GraphiQL is no longer served; any GraphQL client works against `/graphql`.
The code moved from Babel 6 to plain Node ESM, and `axios` was replaced by native `fetch`.

## Consequences

- No in-browser playground at `/graphql`; the README points to external clients and says introspection is on outside production.
- Fewer dependencies and no build step.
- The schema and the public endpoint path (`/graphql`) are unchanged for the two clients.
