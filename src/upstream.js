import { GraphQLError } from 'graphql';

/**
 * Minimal JSON client for the REST service that backs the API (JSONPlaceholder by default).
 * Every failure is logged here and surfaced to GraphQL clients as a generic UPSTREAM_ERROR.
 */
export function createUpstream({
  baseUrl,
  timeoutMs,
  fetchImpl = (...args) => fetch(...args),
  logger = console,
}) {
  async function request(
    method,
    path,
    { query, body, allowNotFound = false } = {},
  ) {
    const url = new URL(baseUrl + path);
    for (const [key, values] of Object.entries(query ?? {})) {
      for (const value of [].concat(values))
        url.searchParams.append(key, String(value));
    }
    try {
      const response = await fetchImpl(url, {
        method,
        headers: {
          accept: 'application/json',
          ...(body ? { 'content-type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (allowNotFound && response.status === 404) return null;
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      logger.error(
        `[upstream] ${method} ${url.pathname}${url.search} failed: ${error.message}`,
      );
      throw new GraphQLError('Upstream service unavailable', {
        extensions: { code: 'UPSTREAM_ERROR' },
      });
    }
  }

  return {
    get: (path, query, options) => request('GET', path, { query, ...options }),
    post: (path, body) => request('POST', path, { body }),
    delete: (path) => request('DELETE', path),
  };
}
