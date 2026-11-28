import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { registerUser, verifyLogin } from '../controllers/authController.js';
import { env } from '../config/env.js';
import { authenticateTokenOnly } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { registerBodySchema } from '../validators/index.js';

export const authRouter = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'test' ? 1000 : 40,
  standardHeaders: true,
  legacyHeaders: false,
});

authRouter.use(authLimiter);

authRouter.post(
  '/register',
  authenticateTokenOnly,
  validateBody(registerBodySchema),
  registerUser
);

authRouter.post('/verify', authenticateTokenOnly, verifyLogin);
