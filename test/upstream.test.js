import { describe, expect, it, vi } from 'vitest';
import { silent } from './helpers.js';
import { createUpstream } from '../src/upstream.js';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status });

describe('createUpstream', () => {
  it('builds the query string with repeated keys', async () => {
    const fetchImpl = vi.fn(async () => json([]));
    await createUpstream({
      baseUrl: 'http://up',
      timeoutMs: 1000,
      fetchImpl,
      logger: silent,
    }).get('/users', { id: [1, 2] });
    expect(String(fetchImpl.mock.calls[0][0])).toBe(
      'http://up/users?id=1&id=2',
    );
  });

  it('returns null on 404 only when allowed, and masks every other failure', async () => {
    const fetchImpl = async () => json({}, 404);
    const upstream = createUpstream({
      baseUrl: 'http://up',
      timeoutMs: 1000,
      fetchImpl,
      logger: silent,
    });
    expect(
      await upstream.get('/posts/1', undefined, { allowNotFound: true }),
    ).toBeNull();
    await expect(upstream.get('/posts/1')).rejects.toMatchObject({
      message: 'Upstream service unavailable',
    });
  });
});
