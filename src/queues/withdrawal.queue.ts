import { Queue } from 'bullmq';
import { Types } from 'mongoose';
import Logger from '../utils/logger';

export interface IWithdrawalJob {
    withdrawalId: string | Types.ObjectId;
    userId: string | Types.ObjectId;
    amount: number | string;
}

const REDIS_CONNECTION = {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
};

// Create a new BullMQ Queue
export const withdrawalQueue = new Queue('WithdrawalQueue', {
    connection: REDIS_CONNECTION,
});

export const addWithdrawalJob = async (jobData: IWithdrawalJob) => {
    try {
        await withdrawalQueue.add('processWithdrawal', jobData);
        Logger.info(`📥 Job added to WithdrawalQueue: ${jobData.withdrawalId}`);
    } catch (error) {
        Logger.error('❌ Error adding job to WithdrawalQueue:', error);
    }
};
