import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import Logger from '../utils/logger';

export const verifySignature = (req: Request, res: Response, next: NextFunction): void => {
    try {
        const clientSignature = req.headers['x-signature'];
        if (!clientSignature) {
            res.status(401).json({ success: false, message: 'Missing x-signature header' });
            return;
        }

        const userSecret = process.env.JWT_SECRET || 'default-secret';

        const sortedBody = Object.keys(req.body).sort().reduce((acc: any, key) => {
            acc[key] = req.body[key];
            return acc;
        }, {});
        const payloadStr = JSON.stringify(sortedBody);

        const expectedSignature = crypto
            .createHmac('sha256', userSecret)
            .update(payloadStr)
            .digest('hex');

        if (clientSignature !== expectedSignature) {
            console.log('\n--- SIGNATURE MISMATCH DEBUGS ---');
            console.log('Client Signature:', clientSignature);
            console.log('Expected Signature:', expectedSignature);
            console.log('Server Payload Str:', payloadStr);
            console.log('Server Secret:', userSecret);

            Logger.warn(`[Security] Invalid signature for user ${(req as any).user?.userId}`);
            res.status(403).json({ success: false, message: 'Invalid payload signature' });
            return;
        }

        next();
    } catch (error) {
        Logger.error('[Security] Error verifying signature:', error);
        res.status(500).json({ success: false, message: 'Internal server error during signature verification' });
    }
};
