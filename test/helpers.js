import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';

export const data = {
  users: [
    { id: 1, name: 'Ada', username: 'ada', email: 'ada@example.com' },
    { id: 2, name: 'Linus', username: 'linus', email: 'linus@example.com' },
  ],
  posts: [
    { id: 1, userId: 1, title: 'First', body: 'one' },
    { id: 2, userId: 2, title: 'Second', body: 'two' },
    { id: 3, userId: 1, title: 'Third', body: 'three' },
  ],
  comments: [
    { id: 1, postId: 1, name: 'c1', email: 'c@example.com', body: 'hi' },
  ],
};

/** In-memory stand-in for the REST upstream; records every call so tests can assert on batching. */
export function fakeUpstream() {
  const calls = [];
  const rows = { ...data };
  const upstream = {
    calls,
    async get(path, query = {}, { allowNotFound } = {}) {
      calls.push(`GET ${path} ${JSON.stringify(query)}`);
      const [, collection, id] = path.split('/');
      let items = rows[collection];
      if (id !== undefined) {
        const item = items.find((candidate) => candidate.id === Number(id));
        if (!item && !allowNotFound) throw new Error('not found');
        return item ?? null;
      }
      if (query.id)
        items = [...items]
          .reverse()
          .filter((item) => [].concat(query.id).includes(item.id)); // reversed on purpose
      for (const key of ['userId', 'postId'])
        if (query[key] !== undefined)
          items = items.filter((item) => item[key] === query[key]);
      return items;
    },
    async post(path, body) {
      calls.push(`POST ${path}`);
      return { id: 99, ...body };
    },
    async delete(path) {
      calls.push(`DELETE ${path}`);
      if (path.endsWith('/404')) throw new Error('not found');
    },
  };
  return upstream;
}

export const silent = { error() {}, log() {} };

export function makeApp(env = {}, upstream = fakeUpstream()) {
  return {
    app: createApp(loadConfig({ NODE_ENV: 'test', ...env }), {
      upstream,
      logger: silent,
    }),
    upstream,
  };
}

/** Starts the app on an ephemeral port and returns a `query()` helper plus `close()`. */
export async function start(app) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    base,
    close: () => new Promise((resolve) => server.close(resolve)),
    async query(query, variables, headers = {}) {
      const response = await fetch(`${base}/graphql`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify({ query, variables }),
      });
      return {
        status: response.status,
        headers: response.headers,
        body: await response.json(),
      };
    },
  };
}
