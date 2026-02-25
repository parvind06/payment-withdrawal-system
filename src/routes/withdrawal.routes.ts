import { Router } from 'express';
import { WithdrawalController } from '../controllers/withdrawal.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { createWithdrawalValidation } from '../validators/withdrawal.validator';
import { verifySignature } from '../middlewares/signature.middleware';

const router = Router();

router.post('/', authenticate, verifySignature, createWithdrawalValidation, validate, WithdrawalController.createWithdrawal);
router.get('/my', authenticate, WithdrawalController.getMyWithdrawals);
router.get('/:id', authenticate, WithdrawalController.getWithdrawalById);

export default router;
