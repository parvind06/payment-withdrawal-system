import jwt, { SignOptions } from 'jsonwebtoken';
import { IJWTPayload } from '../interfaces/user.interface';
import Logger from './logger';

/* -------------------------------------------------------------------------- */
/*                                   Config                                   */
/* -------------------------------------------------------------------------- */

const ACCESS_TOKEN_SECRET = process.env.JWT_SECRET ?? 'dev-access-secret';
const REFRESH_TOKEN_SECRET =
  process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret';

const ACCESS_TOKEN_EXPIRES_IN: SignOptions['expiresIn'] =
  (process.env.JWT_EXPIRES_IN as SignOptions['expiresIn']) ?? '24h';

const REFRESH_TOKEN_EXPIRES_IN: SignOptions['expiresIn'] =
  (process.env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn']) ?? '7d';

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

const signToken = (
  payload: IJWTPayload,
  secret: string,
  expiresIn: SignOptions['expiresIn']
): string => {
  return jwt.sign(payload, secret, { expiresIn });
};

const verifyToken = (token: string, secret: string): IJWTPayload => {
  const decoded = jwt.verify(token, secret);

  if (typeof decoded === 'string') {
    throw new Error('Invalid token payload');
  }

  return decoded as IJWTPayload;
};

/* -------------------------------------------------------------------------- */
/*                                 JWT Service                                */
/* -------------------------------------------------------------------------- */

export class JWTService {
  static generateAccessToken(payload: IJWTPayload): string {
    try {
      return signToken(payload, ACCESS_TOKEN_SECRET, ACCESS_TOKEN_EXPIRES_IN);
    } catch (error) {
      Logger.error('Generate access token failed', error);
      throw new Error('Failed to generate access token');
    }
  }

  static generateRefreshToken(payload: IJWTPayload): string {
    try {
      return signToken(
        payload,
        REFRESH_TOKEN_SECRET,
        REFRESH_TOKEN_EXPIRES_IN
      );
    } catch (error) {
      Logger.error('Generate refresh token failed', error);
      throw new Error('Failed to generate refresh token');
    }
  }

  static verifyAccessToken(token: string): IJWTPayload {
    try {
      return verifyToken(token, ACCESS_TOKEN_SECRET);
    } catch (error) {
      Logger.warn('Invalid access token', error);
      throw new Error('Invalid or expired access token');
    }
  }

  static verifyRefreshToken(token: string): IJWTPayload {
    try {
      return verifyToken(token, REFRESH_TOKEN_SECRET);
    } catch (error) {
      Logger.warn('Invalid refresh token', error);
      throw new Error('Invalid or expired refresh token');
    }
  }

  static decodeToken(token: string): IJWTPayload | null {
    const decoded = jwt.decode(token);
    return typeof decoded === 'string' ? null : (decoded as IJWTPayload);
  }
}
