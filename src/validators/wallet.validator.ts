import { body } from 'express-validator';

export const fundWalletValidation = [
    body('amount')
        .isNumeric()
        .withMessage('Amount must be entirely numeric')
        .custom((value) => {
            if (Number(value) <= 0) {
                throw new Error('Amount must be greater than zero');
            }
            return true;
        }),
];
