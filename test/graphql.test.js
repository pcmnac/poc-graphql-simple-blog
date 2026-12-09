import { afterEach, describe, expect, it } from 'vitest';
import { makeApp, start } from './helpers.js';

let running;
const boot = async (env, upstream) => {
  const made = makeApp(env, upstream);
  running = await start(made.app);
  return { ...running, upstream: made.upstream };
};
afterEach(() => running?.close());

describe('queries', () => {
  it('resolves nested fields and keeps the schema behavior', async () => {
    const api = await boot();
    const { body } = await api.query(
      `{ hello post(id: 1) { title author { name } comments { name post { id } } } }`,
    );
    expect(body.errors).toBeUndefined();
    expect(body.data).toEqual({
      hello: 'Hello GraphQL (spread resolvers + data loader)',
      post: {
        title: 'First',
        author: { name: 'Ada' },
        comments: [{ name: 'c1', post: { id: 1 } }],
      },
    });
  });

  it('batches loads and maps results by id even when the upstream reorders them', async () => {
    const api = await boot();
    const { body } = await api.query(`{ posts { id author { id } } }`);
    expect(body.data.posts.map((post) => [post.id, post.author.id])).toEqual([
      [1, 1],
      [2, 2],
      [3, 1],
    ]);
    expect(
      api.upstream.calls.filter((call) => call.startsWith('GET /users')),
    ).toHaveLength(1);
  });

  it('returns null for a post that does not exist', async () => {
    const api = await boot();
    expect(
      (await api.query(`{ post(id: 42) { id } }`)).body.data.post,
    ).toBeNull();
  });

  it.each(['spread', 'class', 'ad-hoc'])(
    'the %s resolver style serves posts',
    async (resolver) => {
      const api = await boot({ RESOLVER: resolver });
      const { body } = await api.query(
        `{ post(id: 1) { title author { name } comments { name } } }`,
      );
      expect(body.errors).toBeUndefined();
      expect(body.data.post.author.name).toBe('Ada');
    },
  );
});

describe('mutations', () => {
  it('adds a comment after validating the input', async () => {
    const api = await boot();
    const query = `mutation($c: CommentInput!) { addComment(postId: 1, comment: $c) { id name } }`;
    const ok = await api.query(query, {
      c: { name: ' Ana ', body: 'nice', email: 'ana@example.com' },
    });
    expect(ok.body.data.addComment).toEqual({ id: 99, name: 'Ana' });

    const badEmail = await api.query(query, {
      c: { name: 'Ana', body: 'x', email: 'nope' },
    });
    expect(badEmail.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    const empty = await api.query(query, { c: { name: '  ', body: 'x' } });
    expect(empty.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    expect(
      api.upstream.calls.filter((call) => call.startsWith('POST')),
    ).toHaveLength(1);
  });

  it('removeComment returns false when the upstream refuses', async () => {
    const api = await boot();
    expect(
      (
        await api.query(
          `mutation { a: removeComment(id: 1) b: removeComment(id: 404) }`,
        )
      ).body.data,
    ).toEqual({ a: true, b: false });
  });
});

describe('guards', () => {
  const deep = `{ post(id: 1) { comments { post { comments { post { id } } } } } }`;

  it('rejects queries deeper than MAX_QUERY_DEPTH before touching the upstream', async () => {
    const api = await boot({ MAX_QUERY_DEPTH: '4' });
    const { body } = await api.query(deep); // application/json clients get validation errors with status 200
    expect(body.errors[0].extensions.code).toBe('QUERY_TOO_DEEP');
    expect(api.upstream.calls).toHaveLength(0);
  });

  it('disables introspection in production but not in development', async () => {
    const production = await boot({ NODE_ENV: 'production' });
    const blocked = await production.query(
      `{ __schema { queryType { name } } }`,
    );
    expect(blocked.body.errors).toBeDefined();
    await production.close();
    const development = await boot({ NODE_ENV: 'development' });
    expect(
      (await development.query(`{ __schema { queryType { name } } }`)).body.data
        .__schema.queryType.name,
    ).toBe('Query');
  });

  it('hides unexpected upstream failures behind a generic error', async () => {
    const upstream = {
      get: async () => {
        throw new TypeError('secret internal detail');
      },
    };
    const api = await boot({}, upstream);
    const { body } = await api.query(`{ posts { id } }`);
    expect(JSON.stringify(body)).not.toContain('secret');
    expect(body.errors[0].extensions.code).toBe('INTERNAL_SERVER_ERROR');
  });

  it('rejects oversized bodies', async () => {
    const api = await boot({ MAX_BODY_KB: '1' });
    expect((await api.query(`{ hello } # ${'x'.repeat(2000)}`)).status).toBe(
      413,
    );
  });

  it('only sends CORS headers to allowed origins', async () => {
    const api = await boot({ CORS_ORIGINS: 'http://localhost:3000' });
    const allowed = await api.query(`{ hello }`, undefined, {
      origin: 'http://localhost:3000',
    });
    expect(allowed.headers.get('access-control-allow-origin')).toBe(
      'http://localhost:3000',
    );
    const denied = await api.query(`{ hello }`, undefined, {
      origin: 'https://evil.example',
    });
    expect(denied.headers.get('access-control-allow-origin')).toBeNull();
  });
});
