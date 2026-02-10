import mongoose from 'mongoose';
import Logger from '../utils/logger';

export const connectDB = async (): Promise<void> => {
  try {
    if (mongoose.connection.readyState === 1) {
      Logger.warn('⚠️ MongoDB already connected');
      return;
    }

    await mongoose.connect(process.env.MONGODB_URI as string, {
      autoIndex: true
    });

    Logger.info('✅ MongoDB connected');
  } catch (error) {
    Logger.error('❌ MongoDB connection failed', error);
    process.exit(1);
  }
};

export const disconnectDB = async (): Promise<void> => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      Logger.info('🛑 MongoDB disconnected');
    }
  } catch (error) {
    Logger.error('❌ MongoDB disconnection failed', error);
  }
};
