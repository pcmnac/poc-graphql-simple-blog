# Architecture decision records

Short records of decisions that shape this repo. Format (MADR-lite): Title, Status, Context, Decision, Consequences.

| ADR                                                       | Title                                                       |
| --------------------------------------------------------- | ----------------------------------------------------------- |
| [0001](./0001-exact-pins-and-npm-hardening.md)            | Pin every dependency exactly and harden npm                 |
| [0002](./0002-graphql-http-instead-of-express-graphql.md) | Replace express-graphql with graphql-http and drop GraphiQL |
| [0003](./0003-ci-and-security-scanning.md)                | CI, CodeQL, dependency review and SHA-pinned actions        |
| [0004](./0004-graphql-boundary-hardening.md)              | Harden the GraphQL boundary                                 |

## Adding one

Copy the last file, use the next number and a short kebab-case name, set `Status` (`Proposed`, `Accepted`, `Superseded by NNNN`),
date it, and add a row above. Do not rewrite an accepted ADR; write a new one that supersedes it.
