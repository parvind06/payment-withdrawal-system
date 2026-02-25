import { Request, Response } from 'express';
import { WithdrawalService } from '../services/withdrawal.service';
import { asyncHandler } from '../utils/asyncHandler';

export class WithdrawalController {
    static createWithdrawal = asyncHandler(async (req: Request, res: Response) => {
        const userId = (req as any).user.userId;
        const { amount, destination } = req.body;
        const idempotencyKey = req.headers['idempotency-key'] as string;

        const withdrawal = await WithdrawalService.createWithdrawal(
            userId,
            Number(amount),
            destination,
            idempotencyKey
        );

        res.status(201).json({
            status: 'success',
            data: withdrawal
        });
    });

    static getMyWithdrawals = asyncHandler(async (req: Request, res: Response) => {
        const userId = (req as any).user.userId;
        const withdrawals = await WithdrawalService.getMyWithdrawals(userId);

        res.status(200).json({
            status: 'success',
            data: withdrawals
        });
    });

    static getWithdrawalById = asyncHandler(async (req: Request, res: Response) => {
        const { id } = req.params;
        const withdrawal = await WithdrawalService.getWithdrawalById(id);

        // Check if the user owns this withdrawal
        if (withdrawal.userId.toString() !== (req as any).user.userId) {
            res.status(403).json({ status: 'error', message: 'Forbidden access to this withdrawal' });
            return;
        }

        res.status(200).json({
            status: 'success',
            data: withdrawal
        });
    });
}
