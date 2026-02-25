import { Router } from 'express';
import { WalletController } from '../controllers/wallet.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { fundWalletValidation } from '../validators/wallet.validator';

const router = Router();

router.post('/create', authenticate, WalletController.createWallet);
router.get('/me', authenticate, WalletController.getMyWallet);
router.post('/fund', authenticate, fundWalletValidation, validate, WalletController.fundWallet);

export default router;
