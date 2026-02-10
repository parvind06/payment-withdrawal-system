import { Request, Response, NextFunction } from 'express';
import { JWTService } from '../utils/jwt';
import Logger from '../utils/logger';
import { IRequestUser } from '../interfaces/user.interface';

/**
 * Authentication middleware (JWT REQUIRED)
 */
export const authenticate = (
  req: Request & { user?: IRequestUser },
  res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Access token is required',
      });
      return;
    }

    const token = authHeader.split(' ')[1];

    const decoded = JWTService.verifyAccessToken(token) as IRequestUser;

    req.user = decoded;
    next();
  } catch (error) {
    Logger.warn('Authentication failed', error);
    res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
    });
  }
};
