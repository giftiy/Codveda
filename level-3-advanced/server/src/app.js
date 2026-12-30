import path from 'node:path';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { createGraphqlMiddleware } from './graphql.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { authRouter } from './routes/auth.js';
import { notificationRouter } from './routes/notifications.js';
import { projectRouter, taskRouter } from './routes/projects.js';
import { userRouter } from './routes/users.js';

const clientDist = path.join(import.meta.dirname, '../../client/dist');

export async function createApp() {
  const app = express();
  // Behind one hosting proxy, use the visitor's address for rate limiting.
  if (config.isProduction) app.set('trust proxy', 1);

  app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
  app.use(compression());
  app.use(express.json());
  app.use(cookieParser());

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRouter);
  app.use('/api/graphql', await createGraphqlMiddleware());
  app.use('/api/users', requireAuth, userRouter);
  app.use('/api/projects', requireAuth, projectRouter);
  app.use('/api/tasks', requireAuth, taskRouter);
  app.use('/api/notifications', requireAuth, notificationRouter);
  app.use('/api', notFound);

  if (config.isProduction) {
    // Asset names contain a content hash, so browsers can cache them permanently.
    app.use('/assets', express.static(path.join(clientDist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
    app.use(express.static(clientDist));
    app.get('/{*path}', (req, res) => res.sendFile('index.html', { root: clientDist }));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
