import 'dotenv/config';
import { createServer } from 'node:http';
import path from 'node:path';
import express, { type ErrorRequestHandler } from 'express';
import { ApolloServer } from '@apollo/server';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import { ApolloServerPluginLandingPageDisabled } from '@apollo/server/plugin/disabled';
import { expressMiddleware } from '@as-integrations/express4';
import cors from 'cors';
import helmet from 'helmet';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { prisma } from './db/prisma.js';
import { typeDefs } from './graphql/typeDefs.js';
import { resolvers } from './graphql/resolvers.js';
import { DownloadSessionStore } from './lib/downloadSessions.js';
import { operationPolicy } from './lib/graphqlPolicy.js';
import {
  assertServerConfig, getAllowedCorsOrigins, getJwtSecret, getProxyHops,
  getServerPort, readBearerToken, verifyAccessToken, type GraphQLContext,
} from './lib/security.js';

const publicErrorCodes = new Set([
  'BAD_USER_INPUT', 'UNAUTHENTICATED', 'FORBIDDEN', 'RATE_LIMITED', 'BAD_REQUEST',
  'GRAPHQL_PARSE_FAILED', 'GRAPHQL_VALIDATION_FAILED', 'OPERATION_RESOLUTION_FAILURE',
  'PERSISTED_QUERY_NOT_FOUND', 'PERSISTED_QUERY_NOT_SUPPORTED',
]);

const bodyErrorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) { next(error); return; }
  if (error.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request body too large' });
  } else if (error.status === 400 || error.status === 415) {
    res.status(error.status).json({ error: 'Invalid request body' });
  } else {
    res.status(500).json({ error: 'Internal server error' });
  }
};

async function startServer() {
  assertServerConfig();
  const port = getServerPort();
  const jwtSecret = getJwtSecret();
  const production = process.env.NODE_ENV === 'production';
  const app = express();
  const server = createServer(app);
  const downloadSessions = new DownloadSessionStore();
  let stopping = false;

  const apollo = new ApolloServer<GraphQLContext>({
    typeDefs,
    resolvers,
    csrfPrevention: true,
    allowBatchedHttpRequests: false,
    parseOptions: { maxTokens: 5_000 },
    introspection: !production,
    includeStacktraceInErrorResponses: false,
    stopOnTerminationSignals: false,
    plugins: [
      ApolloServerPluginDrainHttpServer({ httpServer: server }),
      operationPolicy(),
      ...(production ? [ApolloServerPluginLandingPageDisabled()] : []),
    ],
    formatError(error) {
      const code = error.extensions?.code;
      if (typeof code === 'string' && publicErrorCodes.has(code)) return error;
      console.error('GraphQL request failed internally', { path: error.path });
      return { message: 'Internal server error', extensions: { code: 'INTERNAL_SERVER_ERROR' } };
    },
  });

  await apollo.start();
  app.disable('x-powered-by');
  app.set('trust proxy', getProxyHops());
  app.set('query parser', 'simple');
  app.use(helmet({
    contentSecurityPolicy: production ? undefined : false,
    strictTransportSecurity: production ? undefined : false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
  app.use(cors({ origin: getAllowedCorsOrigins(), credentials: false }));

  app.use('/images', express.static(path.resolve(process.cwd(), 'public/images')));
  app.get('/api/ping', (_req, res) => res.send('pong from Prisma backend!'));

  let readinessProbe: Promise<boolean> | undefined;
  app.get('/api/ready', async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    if (stopping) {
      res.status(503).json({ ready: false });
      return;
    }

    readinessProbe ??= prisma.$queryRaw`SELECT 1`
      .then(() => true, () => false)
      .finally(() => { readinessProbe = undefined; });

    let timeout: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<boolean>((resolve) => { timeout = setTimeout(() => resolve(false), 2_000); });
    const ready = await Promise.race([readinessProbe, deadline]);
    clearTimeout(timeout);
    res.status(ready && !stopping ? 200 : 503).json({ ready: ready && !stopping });
  });

  app.post('/api/download-session',
    rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false }),
    express.json({ limit: '3mb' }),
    (req, res) => {
      try {
        res.set('Cache-Control', 'no-store').json({ token: downloadSessions.create(req.body ?? {}) });
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid download session' });
      }
    },
  );
  app.get('/api/download', (req, res) => {
    const { token } = req.query;
    if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) {
      res.status(400).send('Missing download token');
      return;
    }
    const session = downloadSessions.take(token);
    if (!session) {
      res.status(410).send('Download link expired or invalid');
      return;
    }
    res.set('Cache-Control', 'no-store');
    res.set('Content-Type', session.mimeType);
    res.set('Content-Disposition', `attachment; filename="${session.filename}"`);
    res.send(session.data);
  });

  app.use('/graphql',
    rateLimit({ windowMs: 60_000, limit: 180, standardHeaders: 'draft-7', legacyHeaders: false }),
    express.json({ limit: '1mb' }),
    (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); },
    expressMiddleware(apollo, {
      context: async ({ req }) => {
        const token = readBearerToken(req.headers.authorization);
        return {
          user: token ? verifyAccessToken(token, jwtSecret) : null,
          clientIp: req.ip ? ipKeyGenerator(req.ip) : undefined,
        };
      },
    }),
  );
  app.use(bodyErrorHandler);

  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
    try {
      await apollo.stop();
    } finally {
      await prisma.$disconnect();
    }
  };

  const shutdownOnSignal = () => {
    void shutdown().catch(() => { process.exitCode = 1; });
  };
  process.once('SIGTERM', shutdownOnSignal);
  process.once('SIGINT', shutdownOnSignal);
  server.on('error', () => {
    console.error('Backend listener failed');
    process.exitCode = 1;
    shutdownOnSignal();
  });
  server.listen(port, process.env.BIND_HOST?.trim() || '0.0.0.0', () => console.log(`Pokédex backend listening on port ${port}`));
}

startServer().catch(async (error: unknown) => {
  console.error(error instanceof Error && /^(JWT_SECRET|DATABASE_URL|PORT|TRUST_PROXY_HOPS|CORS_ORIGIN)/.test(error.message)
    ? error.message : 'Backend startup failed');
  process.exitCode = 1;
  await prisma.$disconnect();
});
