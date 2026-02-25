import { Router } from 'express';
import { TransactionController } from '../controllers/transaction.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.get('/my', authenticate, TransactionController.getMyTransactions);

export default router;
