import cors from 'cors';
import express, { type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { isDatabaseConnected } from './config/db.js';
import { env } from './config/env.js';
import { isFirebaseAdminConfigured } from './config/firebase.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiRouter } from './routes/index.js';

export const createApp = () => {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    })
  );
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: env.nodeEnv === 'test' ? 5000 : 300,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      data: {
        service: 'expensemanager-backend',
        status: 'ok',
        database: isDatabaseConnected() ? 'connected' : 'in-memory',
        auth: isFirebaseAdminConfigured() ? 'firebase' : 'not-configured',
        environment: env.nodeEnv,
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api', apiRouter);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });

  app.use(errorHandler);

  return app;
};
