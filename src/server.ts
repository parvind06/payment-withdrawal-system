// src/server.ts
import 'reflect-metadata';
import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import app from './app';
import Logger from './utils/logger';
import { connectDB, disconnectDB } from './config/db';
import { WithdrawalWorker } from './workers/withdrawal.worker';

const PORT = Number(process.env.PORT || 3000);

class Server {
  private server?: http.Server;

  private configureShutdown(): void {
    const shutdown = async (signal: string) => {
      Logger.info(`🛑 ${signal} received. Shutting down...`);

      try {
        if (this.server) {
          await new Promise<void>((resolve) =>
            this.server!.close(() => resolve())
          );
        }

        await WithdrawalWorker.close();
        await disconnectDB();

        Logger.info('✅ Shutdown complete');
        process.exit(0);
      } catch (error) {
        Logger.error('❌ Shutdown error', error);
        process.exit(1);
      }
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    process.on('uncaughtException', (err) => {
      Logger.error('❌ Uncaught Exception', err);
      shutdown('uncaughtException');
    });
    process.on('unhandledRejection', (reason) => {
      Logger.error('❌ Unhandled Rejection', reason);
      shutdown('unhandledRejection');
    });
  }

  public async start(): Promise<void> {
    await connectDB();
    this.configureShutdown();

    // Start background worker for withdrawals
    WithdrawalWorker.start();

    this.server = app.listen(PORT, () => {
      Logger.info(`🚀 Server running on port ${PORT}`);
      Logger.info(`🌱 ENV: ${process.env.NODE_ENV || 'development'}`);
    });
  }
}

if (process.env.NODE_ENV !== 'test') {
  new Server().start();
}

export default Server;
