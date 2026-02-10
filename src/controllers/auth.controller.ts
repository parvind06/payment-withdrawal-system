import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { asyncHandler } from '../utils/asyncHandler';
import { ValidationService } from '../utils/validators';

export class AuthController {
  private authService = new AuthService();

  register = asyncHandler(async (req: Request, res: Response) => {
    ValidationService.validateRequest(req);

    const user = await this.authService.register({
      name: req.body.name,
      email: req.body.email,
      password: req.body.password,
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: user,
    });
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    ValidationService.validateRequest(req);

    const result = await this.authService.login({
      email: req.body.email,
      password: req.body.password,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  });
  
   // ✅ GET PROFILE
  getProfile = asyncHandler(async (req: any, res: Response) => {
    const user = await this.authService.getProfile(req.user.userId);

    res.status(200).json({
      success: true,
      data: user,
    });
  });

}
