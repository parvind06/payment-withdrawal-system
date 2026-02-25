import { ClientSession, Types } from 'mongoose';
import { TransactionLog, ITransactionLog } from '../models/transaction.log';

export class TransactionRepository {
    static async createLog(
        data: Partial<ITransactionLog>,
        session: ClientSession
    ): Promise<ITransactionLog> {
        const log = new TransactionLog(data);
        return log.save({ session });
    }

    static async findUserLogs(userId: string | Types.ObjectId): Promise<ITransactionLog[]> {
        return TransactionLog.find({ userId }).sort({ createdAt: -1 });
    }
}
