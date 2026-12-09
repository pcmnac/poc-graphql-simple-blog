import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // graphql-http (and graphql) must be loaded through the same module graph as src/, otherwise the
    // schema and the handler end up with two copies of `graphql` ("Cannot use GraphQLSchema from another realm").
    server: { deps: { inline: ['graphql', 'graphql-http'] } },
  },
});
