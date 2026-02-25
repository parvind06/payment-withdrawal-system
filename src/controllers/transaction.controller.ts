import { Request, Response } from 'express';
import { TransactionService } from '../services/transaction.service';
import { asyncHandler } from '../utils/asyncHandler';

export class TransactionController {
    static getMyTransactions = asyncHandler(async (req: Request, res: Response) => {
        const userId = (req as any).user.userId;
        const transactions = await TransactionService.getMyTransactions(userId);

        res.status(200).json({
            status: 'success',
            data: transactions
        });
    });
}
