import { Router } from 'express';
import { body } from 'express-validator';
import { AuthController } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();
const authController = new AuthController();

/* ---------------------------- Validations ---------------------------- */

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .withMessage(
      'Password must contain uppercase, lowercase, number and special character'
    ),
];

const loginValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

/* ------------------------------ Routes ------------------------------- */

router.post('/register', registerValidation, authController.register);

router.post('/login', loginValidation, authController.login);

// Example admin-only route (keep pattern correct)
router.get('/me', authenticate, authController.getProfile);

export default router;
