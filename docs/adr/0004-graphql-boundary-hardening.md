# 0004: Harden the GraphQL boundary

- Status: Accepted
- Date: 2026-12-09

## Context

The schema is cyclic (`Post.comments.post.comments...`), the API had wildcard CORS, and nothing limited input or request size.
There is no authentication: the data is public fake data from JSONPlaceholder.

## Decision

Limit query depth (default 10), turn introspection off in production, cap request body size, rate limit per IP, use `helmet`,
restrict CORS to an allowlist (`CORS_ORIGINS`, no wildcard), validate and trim comment input, build upstream URLs with
`URLSearchParams`, and mask unexpected errors (details only in the log). Settings come from environment variables.

## Consequences

- Browsers from other origins are blocked until added to `CORS_ORIGINS`; queries deeper than 10 are rejected.
- Authentication is still out of scope; put the API behind your own before using a real store.
