import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { validate } from '../middlewares/validate.middleware';
import { body } from 'express-validator';

export const adminSeedValidation = [
    body('userId').notEmpty().withMessage('userId is required'),
    body('amount')
        .isNumeric()
        .withMessage('Amount must be numeric')
        .custom((value) => {
            if (Number(value) <= 0) {
                throw new Error('Amount must be strictly positive');
            }
            return true;
        }),
];

const router = Router();
router.post('/seed-wallet', adminSeedValidation, validate, AdminController.seedWallet);

export default router;
