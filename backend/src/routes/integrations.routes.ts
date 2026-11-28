import { Router } from 'express';
import {
  getAugmontStatusHandler,
  handleAugmontWebhook,
} from '../integrations/augmont/augmont.controller.js';
import {
  getJarStatusHandler,
  handleJarWebhook,
} from '../integrations/jar/jar.controller.js';
import {
  disconnectZerodhaHandler,
  exchangeZerodhaCallbackHandler,
  getZerodhaStatusHandler,
  initiateZerodhaOAuthHandler,
} from '../integrations/zerodha/zerodha.controller.js';
import { authenticate } from '../middleware/auth.js';

export const integrationsRouter = Router();

// Jar endpoints
integrationsRouter.get('/jar/status', authenticate, getJarStatusHandler);
integrationsRouter.post('/jar/webhook', handleJarWebhook);

// Augmont Gold & Silver endpoints
integrationsRouter.get('/augmont/status', authenticate, getAugmontStatusHandler);
integrationsRouter.post('/augmont/webhook', handleAugmontWebhook);

// Zerodha Kite Connect official OAuth flow endpoints
integrationsRouter.get('/zerodha/status', authenticate, getZerodhaStatusHandler);
integrationsRouter.post('/zerodha/oauth/start', authenticate, initiateZerodhaOAuthHandler);
integrationsRouter.post('/zerodha/oauth/callback', authenticate, exchangeZerodhaCallbackHandler);
integrationsRouter.post('/zerodha/disconnect', authenticate, disconnectZerodhaHandler);
