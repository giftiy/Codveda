import cors from 'cors';
import express from 'express';
import { HttpError } from './http-error.js';
import { createProductStore } from './product-store.js';
import { createProductRouter } from './product-routes.js';

export function createApp(store = createProductStore()) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/products', createProductRouter(store));

  app.use((req) => {
    throw new HttpError(404, `Cannot ${req.method} ${req.path}`);
  });

  // Express recognises an error handler by its four parameters.
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);

    // body-parser errors (malformed JSON, body too large) carry their own 4xx status.
    const status = error.status ?? 500;
    if (status >= 500) console.error(error);

    res.status(status).json({
      error: {
        message: status >= 500 ? 'Internal server error' : error.message,
        ...(error.details && { details: error.details }),
      },
    });
  });

  return app;
}
