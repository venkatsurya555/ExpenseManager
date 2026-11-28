import { Router } from 'express';
import { getMyProfile, updateMyProfile } from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { profileUpdateSchema } from '../validators/index.js';

export const userRouter = Router();

userRouter.use(authenticate);
userRouter.get('/me', getMyProfile);
userRouter.patch('/me', validateBody(profileUpdateSchema), updateMyProfile);
