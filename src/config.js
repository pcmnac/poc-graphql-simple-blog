const RESOLVER_STYLES = ['dataloader', 'spread', 'class', 'ad-hoc'];

function int(env, name, fallback, { min, max }) {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(
      `${name} must be an integer between ${min} and ${max}, got "${raw}"`,
    );
  }
  return value;
}

function bool(env, name, fallback) {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  throw new Error(`${name} must be "true" or "false", got "${raw}"`);
}

function url(env, name, fallback) {
  const raw = env[name] || fallback;
  try {
    return new URL(raw).toString().replace(/\/$/, '');
  } catch {
    throw new Error(`${name} must be an absolute URL, got "${raw}"`);
  }
}

/** Reads and validates the configuration from environment variables (see `.env.example`). */
export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const production = nodeEnv === 'production';
  const resolver = env.RESOLVER || 'dataloader';
  if (!RESOLVER_STYLES.includes(resolver)) {
    throw new Error(
      `RESOLVER must be one of ${RESOLVER_STYLES.join(', ')}, got "${resolver}"`,
    );
  }
  return {
    nodeEnv,
    port: int(env, 'PORT', 8080, { min: 0, max: 65535 }),
    // `API` was the variable name before the 2026 modernization; it is still honored.
    upstreamUrl: url(
      { UPSTREAM_API_URL: env.UPSTREAM_API_URL || env.API },
      'UPSTREAM_API_URL',
      'https://jsonplaceholder.typicode.com',
    ),
    upstreamTimeoutMs: int(env, 'UPSTREAM_TIMEOUT_MS', 5000, {
      min: 100,
      max: 60000,
    }),
    corsOrigins: (
      env.CORS_ORIGINS ?? 'http://localhost:3000,http://localhost:4200'
    )
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    // Schema introspection is a development convenience: off by default in production.
    introspection: bool(env, 'GRAPHQL_INTROSPECTION', !production),
    maxQueryDepth: int(env, 'MAX_QUERY_DEPTH', 10, { min: 1, max: 100 }),
    maxBodyKb: int(env, 'MAX_BODY_KB', 100, { min: 1, max: 10240 }),
    rateLimitPerMinute: int(env, 'RATE_LIMIT_PER_MINUTE', 120, {
      min: 0,
      max: 100000,
    }),
    resolver,
    resolverStyles: RESOLVER_STYLES,
  };
}
