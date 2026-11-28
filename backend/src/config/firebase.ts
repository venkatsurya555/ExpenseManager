import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { DecodedAuthToken } from '../middleware/auth.js';
import { env } from './env.js';

let firebaseApp: App | null = null;

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(
    env.firebaseProjectId &&
      env.firebaseClientEmail &&
      env.firebasePrivateKey &&
      !env.firebasePrivateKey.includes('YOUR_PRIVATE_KEY_HERE')
  );
}

export function initFirebaseAdmin(): App | null {
  if (firebaseApp) return firebaseApp;
  if (getApps().length > 0) {
    firebaseApp = getApps()[0];
    return firebaseApp;
  }

  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  firebaseApp = initializeApp({
    credential: cert({
      projectId: env.firebaseProjectId,
      clientEmail: env.firebaseClientEmail,
      privateKey: env.firebasePrivateKey,
    }),
  });

  return firebaseApp;
}

export async function verifyFirebaseIdToken(
  idToken: string
): Promise<DecodedAuthToken> {
  const app = initFirebaseAdmin();
  if (!app) {
    throw new Error('Firebase Admin SDK is not configured');
  }

  // checkRevoked=true rejects tokens for suspended/revoked users immediately
  const decoded = await getAuth(app).verifyIdToken(idToken, true);
  if (!decoded.email) {
    throw new Error('Verified Firebase token does not contain an email address');
  }

  return {
    uid: decoded.uid,
    email: decoded.email.toLowerCase(),
    name: typeof decoded.name === 'string' ? decoded.name : undefined,
  };
}

export async function syncFirebaseUserDisabledState(
  firebaseUid: string,
  disabled: boolean
): Promise<void> {
  const app = initFirebaseAdmin();
  if (!app) return;

  const auth = getAuth(app);
  await auth.updateUser(firebaseUid, { disabled });
  if (disabled) {
    await auth.revokeRefreshTokens(firebaseUid);
  }
}

export async function setFirebaseAdminClaim(firebaseUid: string): Promise<void> {
  const app = initFirebaseAdmin();
  if (!app) {
    throw new Error('Firebase Admin SDK is not configured');
  }
  await getAuth(app).setCustomUserClaims(firebaseUid, { role: 'ADMIN' });
}
