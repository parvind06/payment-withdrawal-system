import { WalletRepository } from '../repositories/wallet.repository';
import { TransactionRepository } from '../repositories/transaction.repository';
import mongoose from 'mongoose';
import { withTransaction } from '../utils/transaction';

export class WalletService {
    static async createWallet(userId: string) {
        const existing = await WalletRepository.getWalletByUserId(userId);
        if (existing) {
            throw { status: 400, message: 'Wallet already exists' };
        }
        const wallet = await WalletRepository.createWallet(userId);
        return {
            balance: wallet.balance.toString(),
            currency: wallet.currency,
            updatedAt: wallet.updatedAt
        };
    }

    static async getMyWallet(userId: string) {
        let wallet = await WalletRepository.getWalletByUserId(userId);
        if (!wallet) {
            wallet = await WalletRepository.createWallet(userId);
        }
        return {
            balance: wallet.balance.toString(),
            currency: wallet.currency,
            updatedAt: wallet.updatedAt
        };
    }

    static async fundWallet(userId: string, amount: number) {
        if (amount <= 0) {
            throw { status: 400, message: 'Amount must be positive' };
        }

        let existingWallet = await WalletRepository.getWalletByUserId(userId);
        if (!existingWallet) {
            existingWallet = await WalletRepository.createWallet(userId);
        }

        return withTransaction(async (session) => {
            const wallet = await WalletRepository.fundWallet(userId, amount, session);
            if (!wallet) {
                throw { status: 404, message: 'Wallet not found' };
            }

            await TransactionRepository.createLog({
                userId: new mongoose.Types.ObjectId(userId),
                type: 'fund',
                amount: amount as any,
                beforeBalance: (Number(wallet.balance.toString()) - amount) as any,
                afterBalance: wallet.balance,
                status: 'success',
                referenceId: `FUND-${Date.now()}`
            }, session);

            return {
                balance: wallet.balance.toString(),
                currency: wallet.currency,
                updatedAt: wallet.updatedAt
            };
        });
    }
}
