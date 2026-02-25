import { Request, Response } from 'express';
import { WalletService } from '../services/wallet.service';
import { asyncHandler } from '../utils/asyncHandler';

export class AdminController {
    // Only for testing usage to seed a wallet with funds
    static seedWallet = asyncHandler(async (req: Request, res: Response) => {
        const { userId, amount } = req.body;

        const count = Number(amount);
        if (isNaN(count) || count <= 0) {
            res.status(400).json({ status: 'error', message: 'Invalid amount' });
            return;
        }

        const wallet = await WalletService.fundWallet(userId, count);
        res.status(200).json({
            status: 'success',
            data: wallet
        });
    });
}
