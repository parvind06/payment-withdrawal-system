import { Request, Response } from 'express';
import { WalletService } from '../services/wallet.service';
import { asyncHandler } from '../utils/asyncHandler';

export class WalletController {

    static createWallet = asyncHandler(async (req: Request, res: Response) => {
        const userId = (req as any).user.userId;
        const wallet = await WalletService.createWallet(userId);
        res.status(201).json({
            status: 'success',
            data: wallet
        });
    });

    static getMyWallet = asyncHandler(async (req: Request, res: Response) => {
        const userId = (req as any).user.userId;
        const wallet = await WalletService.getMyWallet(userId);
        res.status(200).json({
            status: 'success',
            data: wallet
        });
    });

    static fundWallet = asyncHandler(async (req: Request, res: Response) => {
        const userId = (req as any).user.userId;
        const { amount } = req.body;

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
