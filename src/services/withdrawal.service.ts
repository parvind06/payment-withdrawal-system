import { WithdrawalRepository } from '../repositories/withdrawal.repository';
import { WalletRepository } from '../repositories/wallet.repository';
import { TransactionRepository } from '../repositories/transaction.repository';
import { withdrawalQueue } from '../queues/withdrawal.queue';
import { User } from '../models/user.model';
import mongoose from 'mongoose';
import { withTransaction } from '../utils/transaction';
import Logger from '../utils/logger';

export class WithdrawalService {
    static async createWithdrawal(
        userId: string,
        amount: number,
        destination: string,
        idempotencyKey: string
    ) {
        const user = await User.findById(userId);
        if (!user || user.status !== 'active') {
            throw { status: 403, message: 'User is not active or not found' };
        }

        // Attempt to wrap the entire operation in a retriable transaction block.
        // If WriteConflict occurs (e.g. concurrent operations modifying Wallet __v),
        // withTransaction will back off exponentially and retry.
        const result = await withTransaction(async (session) => {
            // 1. Enforce Idempotency First
            const existing = await WithdrawalRepository.findByIdempotencyKey(idempotencyKey, session);
            if (existing) {
                return { existing: true, withdrawal: existing };
            }

            // 2. Optimistic Atomic Wallet Deduction Lock
            // The combination of $gte and __v optimistic concurrency guarantees we never drop below 0
            const wallet = await WalletRepository.findAndDeductBalance(userId, amount, session);
            if (!wallet) {
                throw { status: 400, message: 'Insufficient balance or wallet not found' };
            }

            // 3. Insert specific withdrawal (this collection enforces unique on idempotencyKey)
            const withdrawal = await WithdrawalRepository.createWithdrawal({
                userId: new mongoose.Types.ObjectId(userId),
                amount: amount as any,
                destination,
                idempotencyKey,
                status: 'pending'
            }, session);

            // 4. Trace the transaction reliably
            await TransactionRepository.createLog({
                userId: new mongoose.Types.ObjectId(userId),
                withdrawalId: (withdrawal as any)._id as mongoose.Types.ObjectId,
                type: 'withdrawal',
                amount: amount as any,
                beforeBalance: (Number(wallet.balance.toString()) + amount) as any,
                afterBalance: wallet.balance,
                status: 'pending',
                referenceId: `WD-${(withdrawal as any)._id}-${Date.now()}`
            }, session);

            return { existing: false, withdrawal };
        });

        if (!result.existing) {
            // If we freshly created this via transaction commit, trigger async worker queue
            withdrawalQueue.pushJob({
                withdrawalId: (result.withdrawal as any)._id as string,
                userId,
                amount
            });
            Logger.info(`[WithdrawalService] Job pushed to queue for ${(result.withdrawal as any)._id}`);
        }

        return result.withdrawal;
    }

    static async getMyWithdrawals(userId: string) {
        return WithdrawalRepository.findUserWithdrawals(userId);
    }

    static async getWithdrawalById(id: string) {
        const withdrawal = await WithdrawalRepository.findById(id);
        if (!withdrawal) {
            throw { status: 404, message: 'Withdrawal not found' };
        }
        return withdrawal;
    }
}
