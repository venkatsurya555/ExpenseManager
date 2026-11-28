import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import {
  initFirebaseAdmin,
  isFirebaseAdminConfigured,
  verifyFirebaseIdToken,
} from './config/firebase.js';
import { setTokenVerifier } from './middleware/auth.js';
import { seedDefaultCategories } from './scripts/seedCategories.js';
import { setDataStore } from './services/dataStore.js';
import { startMetalRateScheduler } from './services/metalRates/rateScheduler.service.js';
import { MongooseDataStore } from './services/mongooseDataStore.js';

async function bootstrap() {
  if (env.mongodbUri) {
    await connectDatabase(env.mongodbUri);
    setDataStore(new MongooseDataStore());
    await seedDefaultCategories();
    console.log('MongoDB data store active and default categories verified.');
  } else if (env.nodeEnv === 'production') {
    throw new Error('MONGODB_URI must be set in production.');
  } else {
    console.warn(
      '[Warning] MONGODB_URI is not set in backend/.env. Using in-memory fallback store for local development.'
    );
  }

  if (isFirebaseAdminConfigured()) {
    initFirebaseAdmin();
    setTokenVerifier(verifyFirebaseIdToken);
    console.log('Firebase Admin SDK initialized and token verification active.');
  } else if (env.nodeEnv === 'production') {
    throw new Error('Firebase Admin SDK credentials must be set in production.');
  } else {
    console.warn(
      '[Warning] Firebase Admin credentials not configured in backend/.env. Protected routes will return 503 until configured.'
    );
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(
      `ExpenseManager backend listening on http://localhost:${env.port}`
    );
    startMetalRateScheduler();
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start backend server:', err);
  process.exit(1);
});
