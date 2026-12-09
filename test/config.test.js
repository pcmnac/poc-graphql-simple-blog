import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('has safe defaults', () => {
    const config = loadConfig({});
    expect(config).toMatchObject({
      port: 8080,
      introspection: true,
      maxQueryDepth: 10,
      resolver: 'dataloader',
    });
    expect(config.upstreamUrl).toBe('https://jsonplaceholder.typicode.com');
    expect(config.corsOrigins).toEqual([
      'http://localhost:3000',
      'http://localhost:4200',
    ]);
  });

  it('turns introspection off in production unless asked', () => {
    expect(loadConfig({ NODE_ENV: 'production' }).introspection).toBe(false);
    expect(
      loadConfig({ NODE_ENV: 'production', GRAPHQL_INTROSPECTION: 'true' })
        .introspection,
    ).toBe(true);
  });

  it('honors the legacy API variable and strips the trailing slash', () => {
    expect(loadConfig({ API: 'http://example.com/' }).upstreamUrl).toBe(
      'http://example.com',
    );
  });

  it.each([
    { PORT: 'abc' },
    { PORT: '70000' },
    { RESOLVER: 'nope' },
    { UPSTREAM_API_URL: 'not a url' },
    { GRAPHQL_INTROSPECTION: 'yes' },
  ])('rejects invalid values %j', (env) =>
    expect(() => loadConfig(env)).toThrow(),
  );
});
