import { USER_ROLES, USER_STATUSES } from '@expensemanager/shared';
import { getAuth } from 'firebase-admin/auth';
import { pathToFileURL } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { initFirebaseAdmin, setFirebaseAdminClaim } from '../config/firebase.js';
import { UserModel } from '../models/User.js';

/**
 * Trusted server-side CLI script to promote an account to ADMIN.
 * Usage: npm --workspace=backend run create:admin -- admin@example.com
 */
async function promoteToAdmin(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('Please provide a valid email address.');
  }

  const firebaseApp = initFirebaseAdmin();
  if (!firebaseApp) {
    throw new Error(
      'Firebase Admin SDK credentials must be configured in backend/.env'
    );
  }
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI must be configured in backend/.env');
  }

  await connectDatabase(env.mongodbUri);

  const firebaseUser = await getAuth(firebaseApp).getUserByEmail(normalizedEmail);
  await setFirebaseAdminClaim(firebaseUser.uid);

  const userDoc = await UserModel.findOneAndUpdate(
    { firebaseUid: firebaseUser.uid },
    {
      $set: {
        role: USER_ROLES.ADMIN,
        status: USER_STATUSES.ACTIVE,
        email: normalizedEmail,
      },
      $setOnInsert: {
        name: firebaseUser.displayName || 'Administrator',
        preferredCurrency: 'INR',
      },
    },
    { upsert: true, new: true }
  );

  console.log(
    `Promoted ${userDoc.email} (uid=${userDoc.firebaseUid}) to role=${userDoc.role}.`
  );
}

const isDirectRun =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const targetEmail = process.argv[2];
  (async () => {
    try {
      if (!targetEmail) {
        throw new Error(
          'Missing email argument. Example: npm --workspace=backend run create:admin -- admin@example.com'
        );
      }
      await promoteToAdmin(targetEmail);
    } catch (err) {
      console.error('[createAdmin error]', (err as Error).message);
      process.exitCode = 1;
    } finally {
      await disconnectDatabase();
    }
  })();
}
