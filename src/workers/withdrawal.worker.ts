import { Worker, Job } from 'bullmq';
import { IWithdrawalJob } from '../queues/withdrawal.queue';
import { WithdrawalRepository } from '../repositories/withdrawal.repository';
import { TransactionLog } from '../models/transaction.log';
import { WalletRepository } from '../repositories/wallet.repository';

import Logger from '../utils/logger';
import { withTransaction } from '../utils/transaction';

const REDIS_CONNECTION = {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
};

export class WithdrawalWorker {
    private static worker: Worker;

    static start() {
        this.worker = new Worker(
            'WithdrawalQueue',
            async (job: Job<IWithdrawalJob>) => {
                await this.processJob(job.data);
            },
            { connection: REDIS_CONNECTION }
        );

        this.worker.on('completed', (job) => {
            Logger.info(`[Worker] Job ${job.id} completed successfully`);
        });

        this.worker.on('failed', (job, err) => {
            Logger.error(`[Worker] Job ${job?.id} failed with error ${err.message}`);
        });

        Logger.info('[Worker] Withdrawal worker started listening on Redis queue.');
    }

    static async close() {
        if (this.worker) {
            await this.worker.close();
            Logger.info('[Worker] Withdrawal worker closed.');
        }
    }

    private static async processJob(job: IWithdrawalJob) {
        Logger.info(`[Worker] Processing withdrawal ID: ${job.withdrawalId}`);

        // Strict transition ensures worker pulls a pending job exclusively
        const withdrawal = await WithdrawalRepository.updateStatusStrict(job.withdrawalId, 'pending', 'processing');
        if (!withdrawal) {
            Logger.warn(`[Worker] Withdrawal ${job.withdrawalId} could not be advanced to processing.`);
            return;
        }

        // Simulate payment gateway delay (3 to 5 seconds)
        const delay = Math.floor(Math.random() * 2000) + 3000;
        await new Promise(resolve => setTimeout(resolve, delay));

        // Simulate success/fail outcome (e.g. 90% success)
        const isSuccess = Math.random() > 0.1;

        await withTransaction(async (session) => {
            if (isSuccess) {
                // Ensure state transition is strictly from 'processing' to 'success'
                const withdrawal = await WithdrawalRepository.updateStatusStrict(job.withdrawalId, 'processing', 'success', undefined, session);
                if (!withdrawal) {
                    Logger.warn(`[Worker] Withdrawal ${job.withdrawalId} could not be advanced to success (Invalid state or concurrent update).`);
                    return;
                }
                Logger.info(`[Worker] Withdrawal ID ${job.withdrawalId} succeeded.`);
            } else {
                // strict transition to failed
                const withdrawal = await WithdrawalRepository.updateStatusStrict(job.withdrawalId, 'processing', 'failed', 'Rejected by payment gateway', session);
                if (!withdrawal) {
                    Logger.warn(`[Worker] Withdrawal ${job.withdrawalId} could not be advanced to failed (Invalid state or concurrent update).`);
                    return;
                }

                // Refund the wallet
                const wallet = await WalletRepository.fundWallet(job.userId, job.amount, session);

                // Log the refund transaction
                if (wallet) {
                    const log = new TransactionLog({
                        userId: job.userId,
                        withdrawalId: job.withdrawalId,
                        type: 'refund',
                        amount: job.amount,
                        beforeBalance: Number(wallet.balance.toString()) - Number(job.amount),
                        afterBalance: wallet.balance,
                        status: 'success',
                        referenceId: `REF-${job.withdrawalId}-${Date.now()}`
                    });
                    await log.save({ session });
                }

                Logger.info(`[Worker] Withdrawal ID ${job.withdrawalId} failed and refunded.`);
            }
        });
    }
}
