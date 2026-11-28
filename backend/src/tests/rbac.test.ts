import { USER_ROLES } from '@expensemanager/shared';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../app.js';
import {
  isFirebaseAdminConfigured,
  verifyFirebaseIdToken,
} from '../config/firebase.js';
import { setTokenVerifier } from '../middleware/auth.js';
import { InMemoryDataStore, setDataStore } from '../services/dataStore.js';

describe('Phase 7 Firebase Auth & RBAC Security Checks', () => {
  let baseUrl = '';
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  let store: InMemoryDataStore;

  before(async () => {
    store = new InMemoryDataStore();
    setDataStore(store);

    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    setTokenVerifier(null);
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('fails closed with 503 AUTH_NOT_CONFIGURED when no token verifier is active', async () => {
    setTokenVerifier(null);
    const res = await fetch(`${baseUrl}/api/users/me`, {
      headers: { Authorization: 'Bearer fake-token' },
    });
    assert.equal(res.status, 503);
    const body = (await res.json()) as any;
    assert.equal(body.error.code, 'AUTH_NOT_CONFIGURED');
  });

  it('rejects verifyFirebaseIdToken cleanly when Firebase Admin env is missing', async () => {
    if (!isFirebaseAdminConfigured()) {
      await assert.rejects(
        verifyFirebaseIdToken('any-token'),
        /not configured/
      );
    }
  });

  it('blocks deactivated users and prevents admins from self-suspending', async () => {
    const user = await store.createUser({
      firebaseUid: 'uid-deact-1',
      name: 'Deact User',
      email: 'deact@example.com',
      preferredCurrency: 'INR',
      role: USER_ROLES.USER,
    });
    await store.updateUserProfile(user.id, { status: 'DEACTIVATED' });

    const admin = await store.createUser({
      firebaseUid: 'uid-admin-rbac',
      name: 'Root Admin',
      email: 'rootadmin@example.com',
      preferredCurrency: 'INR',
      role: USER_ROLES.ADMIN,
    });

    setTokenVerifier(async (token) => {
      if (token === 'deact-token') {
        return { uid: 'uid-deact-1', email: 'deact@example.com' };
      }
      if (token === 'admin-token') {
        return { uid: 'uid-admin-rbac', email: 'rootadmin@example.com' };
      }
      throw new Error('Invalid');
    });

    const deactRes = await fetch(`${baseUrl}/api/users/me`, {
      headers: { Authorization: 'Bearer deact-token' },
    });
    assert.equal(deactRes.status, 403);
    const deactJson = (await deactRes.json()) as any;
    assert.equal(deactJson.error.code, 'ACCOUNT_RESTRICTED');

    const selfSuspendRes = await fetch(
      `${baseUrl}/api/admin/users/${admin.id}/status`,
      {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer admin-token',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'SUSPENDED' }),
      }
    );
    assert.equal(selfSuspendRes.status, 400);
    const selfJson = (await selfSuspendRes.json()) as any;
    assert.equal(selfJson.error.code, 'SELF_STATUS_CHANGE_FORBIDDEN');
  });
});
