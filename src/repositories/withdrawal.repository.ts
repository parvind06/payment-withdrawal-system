import { ClientSession, Types } from 'mongoose';
import { Withdrawal, IWithdrawal } from '../models/withdrawal.model';

export class WithdrawalRepository {
    static async createWithdrawal(
        data: Partial<IWithdrawal>,
        session: ClientSession
    ): Promise<IWithdrawal> {
        const withdrawal = new Withdrawal(data);
        return withdrawal.save({ session });
    }

    static async findByIdempotencyKey(key: string, session?: ClientSession): Promise<IWithdrawal | null> {
        return Withdrawal.findOne({ idempotencyKey: key }).session(session || null);
    }

    static async findUserWithdrawals(userId: string | Types.ObjectId): Promise<IWithdrawal[]> {
        return Withdrawal.find({ userId }).sort({ createdAt: -1 });
    }

    static async findById(id: string | Types.ObjectId): Promise<IWithdrawal | null> {
        return Withdrawal.findById(id);
    }

    static async updateStatus(
        id: string | Types.ObjectId,
        status: 'pending' | 'processing' | 'success' | 'failed',
        failureReason?: string,
        session?: ClientSession
    ): Promise<IWithdrawal | null> {
        return Withdrawal.findByIdAndUpdate(
            id,
            { status, failureReason, updatedAt: new Date() },
            { new: true, session: session || null }
        );
    }

    static async updateStatusStrict(
        id: string | Types.ObjectId,
        fromStatus: string,
        toStatus: 'processing' | 'success' | 'failed',
        failureReason?: string,
        session?: ClientSession
    ): Promise<IWithdrawal | null> {
        return Withdrawal.findOneAndUpdate(
            { _id: id, status: fromStatus }, // condition protects against multiple workers grabbing same invoice
            { $set: { status: toStatus, failureReason, updatedAt: new Date() } },
            { new: true, session: session || null }
        );
    }
}
