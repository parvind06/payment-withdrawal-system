import { Request, Response, NextFunction } from 'express';
import { ValidationService } from '../utils/validators';

export const validate = (req: Request, res: Response, next: NextFunction) => {
    try {
        ValidationService.validateRequest(req);
        next();
    } catch (error) {
        res.status(422).json(error);
    }
};
