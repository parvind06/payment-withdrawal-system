import bcrypt from 'bcrypt';
import Logger from './logger';

export class PasswordService {
  private static readonly SALT_ROUNDS = 10;

  static async hashPassword(password: string): Promise<string> {
    try {
      const salt = await bcrypt.genSalt(this.SALT_ROUNDS);
      return await bcrypt.hash(password, salt);
    } catch (error) {
      Logger.error('Error hashing password:', error);
      throw new Error('Failed to hash password');
    }
  }

  static async comparePassword(
    plainPassword: string,
    hashedPassword: string
  ): Promise<boolean> {
    try {
      return await bcrypt.compare(plainPassword, hashedPassword);
    } catch (error) {
      Logger.error('Error comparing passwords:', error);
      throw new Error('Failed to compare passwords');
    }
  }

  static validatePassword(password: string): boolean {
    // Minimum 8 characters, at least one uppercase letter,
    // one lowercase letter, one number and one special character
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(password);
  }
}