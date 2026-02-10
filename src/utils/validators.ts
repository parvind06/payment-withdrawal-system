import { Request } from 'express';
import { validationResult } from 'express-validator';

export class ValidationService {
  static validateRequest(req: Request) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorMessages = errors.array().map(error => ({
        field: error,
        message: error.msg
      }));
      throw {
        status: 422,
        message: 'Validation failed',
        errors: errorMessages
      };
    }
  }


  static validateFileType(mimetype: string): boolean {
    const allowedTypes = (process.env.ALLOWED_FILE_TYPES || '').split(',');
    return allowedTypes.includes(mimetype);
  }

  static validateFileSize(size: number): boolean {
    const maxSize = parseInt(process.env.MAX_FILE_SIZE || '10485760'); // 10MB default
    return size <= maxSize;
  }

  static sanitizeInput(input: string): string {
    return input
      .trim()
      .replace(/[<>]/g, '') 
      .replace(/'/g, "''") 
      .substring(0, 1000);
  }

  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  static validatePaginationParams(
    page: number,
    limit: number,
    maxLimit: number = 100
  ): { page: number; limit: number } {
    const validatedPage = Math.max(1, page || 1);
    const validatedLimit = Math.min(
      maxLimit,
      Math.max(1, limit || 10)
    );
    return { page: validatedPage, limit: validatedLimit };
  }
}