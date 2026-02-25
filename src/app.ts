// src/app.ts
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';

import authRoutes from './routes/auth.routes';
import walletRoutes from './routes/wallet.routes';
import withdrawalRoutes from './routes/withdrawal.routes';
import transactionRoutes from './routes/transaction.routes';
import adminRoutes from './routes/admin.routes';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import Logger from './utils/logger';
import rateLimit from 'express-rate-limit';

class App {
  public app: express.Application;

  constructor() {
    this.app = express();
    this.configureMiddleware();
    this.configureRoutes();
    this.configureErrorHandling();
  }

  private configureMiddleware(): void {
    this.app.use(helmet());

    this.app.use(
      cors({
        origin: process.env.CORS_ORIGIN?.split(',') || undefined,
        credentials: true,
      })
    );

    this.app.use(
      '/api',
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 5000,
        standardHeaders: true,
        legacyHeaders: false,
      })
    );

    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    this.app.use(mongoSanitize());
    this.app.use(hpp());

    this.app.use((req, _res, next) => {
      Logger.http(`${req.method} ${req.originalUrl}`);
      next();
    });
  }

  private configureRoutes(): void {
    // Health check
    this.app.get('/health', (_req, res) => {
      res.status(200).json({ status: 'OK' });
    });

    // Auth routes
    this.app.use('/api/auth', authRoutes);

    // Payment System Routes
    this.app.use('/api/wallet', walletRoutes);
    this.app.use('/api/withdrawals', withdrawalRoutes);
    this.app.use('/api/transactions', transactionRoutes);
    this.app.use('/api/admin', adminRoutes);
  }

  private configureErrorHandling(): void {
    this.app.use(notFoundHandler);
    this.app.use(errorHandler);
  }
}

export default new App().app;
