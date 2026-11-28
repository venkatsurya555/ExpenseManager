import { Router } from 'express';
import { getMyFeedback, submitFeedback } from '../controllers/feedbackController.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { feedbackInputSchema } from '../validators/index.js';

export const feedbackRouter = Router();

feedbackRouter.use(authenticate);
feedbackRouter.post('/', validateBody(feedbackInputSchema), submitFeedback);
feedbackRouter.get('/my', getMyFeedback);
