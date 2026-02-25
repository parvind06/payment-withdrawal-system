import { ClientSession, Types } from 'mongoose';
import { Wallet, IWallet } from '../models/wallet.model';

export class WalletRepository {
    static async createWallet(userId: string | Types.ObjectId, session?: ClientSession): Promise<IWallet> {
        const wallet = new Wallet({ userId, balance: 0, currency: 'INR' });
        return wallet.save({ session });
    }

    static async getWalletByUserId(userId: string | Types.ObjectId, session?: ClientSession): Promise<IWallet | null> {
        return Wallet.findOne({ userId }).session(session || null);
    }

    static async findAndDeductBalance(
        userId: string | Types.ObjectId,
        amount: number | string,
        session: ClientSession
    ): Promise<IWallet | null> {
        return Wallet.findOneAndUpdate(
            { userId, balance: { $gte: amount } },
            {
                $inc: { balance: -Number(amount) },
                $set: { updatedAt: new Date() }
            },
            { new: true, session }
        );
    }

    static async fundWallet(
        userId: string | Types.ObjectId,
        amount: number | string,
        session: ClientSession
    ): Promise<IWallet | null> {
        return Wallet.findOneAndUpdate(
            { userId },
            {
                $inc: { balance: Number(amount) },
                $set: { updatedAt: new Date() }
            },
            { new: true, session }
        );
    }
}
