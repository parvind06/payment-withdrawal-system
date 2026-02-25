import { TransactionRepository } from '../repositories/transaction.repository';

export class TransactionService {
    static async getMyTransactions(userId: string) {
        return TransactionRepository.findUserLogs(userId);
    }
}
