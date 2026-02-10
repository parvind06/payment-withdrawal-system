import { User } from '../models/user.model';
import { JWTService } from '../utils/jwt';
import { PasswordService } from '../utils/bcrypt';
import {
  IUser,
  ILoginCredentials,
  IAuthResponse,
  ICreateUser,
} from '../interfaces/user.interface';
import Logger from '../utils/logger';

export class AuthService {
  async register(userData: ICreateUser): Promise<{
    user: Omit<IUser, 'password'>;
    accessToken: string;
  }> {
    try {
      const existingUser = await User.findOne({ email: userData.email });
      if (existingUser) {
        throw { status: 409, message: 'User with this email already exists' };
      }

      if (!PasswordService.validatePassword(userData.password)) {
        throw {
          status: 422,
          message:
            'Password must contain uppercase, lowercase, number and special character',
        };
      }

      const hashedPassword = await PasswordService.hashPassword(
        userData.password
      );

      const user = await User.create({
        name: userData.name,
        email: userData.email,
        password: hashedPassword,
        isActive: true,
      });

      // ✅ Generate token on signup
      const payload = {
        userId: user._id.toString(),
        email: user.email,
      };

      const accessToken = JWTService.generateAccessToken(payload);

      const { password, ...safeUser } = user.toObject();

      return {
        user: safeUser as Omit<IUser, 'password'>,
        accessToken,
      };
    } catch (error) {
      Logger.error('Registration error', error);
      throw error;
    }
  }


  async login(credentials: ILoginCredentials): Promise<IAuthResponse> {
    try {
      const user = await User.findOne({ email: credentials.email }).select(
        '+password'
      );

      if (!user) {
        throw { status: 401, message: 'Invalid credentials' };
      }

      if (!user.isActive) {
        throw { status: 403, message: 'Account is deactivated' };
      }

      const isValid = await PasswordService.comparePassword(
        credentials.password,
        user.password
      );

      if (!isValid) {
        throw { status: 401, message: 'Invalid credentials' };
      }

      const payload = {
        userId: user._id,
        email: user.email,
      };

      const accessToken = JWTService.generateAccessToken(payload);
      const refreshToken = JWTService.generateRefreshToken(payload);

      const { password, ...safeUser } = user.toObject();

      return {
        user: safeUser as Omit<IUser, 'password'>,
        accessToken,
        refreshToken,
      };
    } catch (error) {
      Logger.error('Login error', error);
      throw error;
    }
  }
  // ✅ GET PROFILE
  async getProfile(userId: string): Promise<Omit<IUser, 'password'>> {
    const user = await User.findById(userId);

    if (!user) {
      throw { status: 404, message: 'User not found' };
    }

    const { password, ...safeUser } = user.toObject();
    return safeUser as Omit<IUser, 'password'>;
  }
}
