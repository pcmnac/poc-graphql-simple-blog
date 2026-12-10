# 0003: CI, CodeQL, dependency review and SHA-pinned actions

- Status: Accepted
- Date: 2026-12-09

## Context

The repo had no CI. Supply-chain risk also exists in workflow actions, not only in npm packages.

## Decision

- `ci.yml` runs on push to `main` and on pull requests with `contents: read`: `npm ci`, `npm run check`, `npm audit` (Node 24).
- `codeql.yml` scans on push to `main`, on pull requests and weekly; a `dependency-review` job runs on pull requests.
- Every `uses:` is pinned by full commit SHA with a `# vX.Y.Z` comment; Dependabot bumps both. The Docker base image is pinned by digest.
- No deploy job and no secrets in the workflows.

## Consequences

- Pull requests fail on lint, format, test, high advisories or risky new dependencies.
- Action and image updates arrive through Dependabot PRs instead of moving tags.
