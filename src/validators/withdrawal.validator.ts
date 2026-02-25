import { body, header } from 'express-validator';

export const createWithdrawalValidation = [
    header('idempotency-key')
        .notEmpty()
        .withMessage('Idempotency-Key header is required')
        .isString(),
    body('amount')
        .isNumeric()
        .withMessage('Amount must be numeric')
        .custom((value) => {
            if (Number(value) <= 0) {
                throw new Error('Amount must be strictly positive');
            }
            return true;
        }),
    body('destination')
        .notEmpty()
        .withMessage('Destination is required')
        .isString()
        .trim(),
];
