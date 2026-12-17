import express from 'express';
import cors from 'cors';
import { apiRoutes } from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

export function buildApp({ clientOrigin }) {
  const app = express();
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json());

  app.use('/api', apiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
