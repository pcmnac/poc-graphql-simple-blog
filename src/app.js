import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { createHandler } from 'graphql-http/lib/use/express';
import { GraphQLError, NoSchemaIntrospectionCustomRule } from 'graphql';
import helmet from 'helmet';
import morgan from 'morgan';
import pkg from '../package.json' with { type: 'json' };
import { depthLimit } from './graphql/depth-limit.js';
import { schema } from './graphql/schema.js';
import { createContext, createRoot } from './resolvers/index.js';
import { createUpstream } from './upstream.js';

/** Hides the details of unexpected (non-GraphQLError) failures from clients; they are logged instead. */
export const maskUnexpectedErrors = (logger) => (error) => {
  if (!error.originalError || error.originalError instanceof GraphQLError)
    return error;
  logger.error('[graphql] unexpected error:', error.originalError);
  return new GraphQLError('Internal server error', {
    path: error.path,
    extensions: { code: 'INTERNAL_SERVER_ERROR' },
  });
};

export function createApp(config, { upstream, logger = console } = {}) {
  const client =
    upstream ??
    createUpstream({
      baseUrl: config.upstreamUrl,
      timeoutMs: config.upstreamTimeoutMs,
      logger,
    });
  const rules = [
    depthLimit(config.maxQueryDepth),
    ...(config.introspection ? [] : [NoSchemaIntrospectionCustomRule]),
  ];

  const app = express();
  app.disable('x-powered-by');
  if (config.nodeEnv !== 'test')
    app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));
  app.use(helmet());
  // Browser clients must be listed in CORS_ORIGINS; requests without an Origin header (curl, servers) are unaffected.
  app.use(
    cors({ origin: config.corsOrigins, methods: ['GET', 'POST', 'OPTIONS'] }),
  );
  if (config.rateLimitPerMinute > 0) {
    app.use(
      rateLimit({
        windowMs: 60_000,
        limit: config.rateLimitPerMinute,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
      }),
    );
  }

  app.get('/', (_req, res) => res.json({ version: pkg.version }));
  app.get('/healthz', (_req, res) => res.json({ status: 'ok' }));

  app.use('/graphql', express.json({ limit: `${config.maxBodyKb}kb` }));
  app.all(
    '/graphql',
    createHandler({
      schema,
      rootValue: createRoot(config.resolver),
      context: () => createContext(client),
      validationRules: rules,
      formatError: maskUnexpectedErrors(logger),
    }),
  );

  // Express identifies error handlers by their 4 parameters, hence the unused `_next`.
  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.too.large')
      return res
        .status(413)
        .json({ errors: [{ message: 'Request body too large' }] });
    if (error.status && error.status < 500)
      return res
        .status(error.status)
        .json({ errors: [{ message: 'Bad request' }] });
    logger.error('[http] unexpected error:', error);
    res.status(500).json({ errors: [{ message: 'Internal server error' }] });
  });

  return app;
}
