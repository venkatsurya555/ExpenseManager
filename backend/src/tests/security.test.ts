import { USER_ROLES } from '@expensemanager/shared';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../app.js';
import { setTokenVerifier } from '../middleware/auth.js';
import { InMemoryDataStore, setDataStore } from '../services/dataStore.js';

describe('Phase 10 Security Audit & Regression Suite', () => {
  let baseUrl = '';
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  let store: InMemoryDataStore;

  async function request(
    path: string,
    options: {
      method?: string;
      token?: string;
      body?: unknown;
      origin?: string;
    } = {}
  ) {
    const headers: Record<string, string> = {};
    if (options.token) headers.Authorization = `Bearer ${options.token}`;
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    if (options.origin) headers.Origin = options.origin;

    const res = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const text = await res.text();
    let json: any = text;
    try {
      json = JSON.parse(text);
    } catch {
      // plain text / CSV
    }
    return { status: res.status, headers: res.headers, body: json };
  }

  before(async () => {
    store = new InMemoryDataStore();
    setDataStore(store);

    await store.createUser({
      firebaseUid: 'uid-sec-a',
      name: 'User Alpha',
      email: 'alpha@example.com',
      preferredCurrency: 'INR',
      role: USER_ROLES.USER,
    });
    await store.createUser({
      firebaseUid: 'uid-sec-b',
      name: 'User Beta',
      email: 'beta@example.com',
      preferredCurrency: 'INR',
      role: USER_ROLES.USER,
    });
    await store.createUser({
      firebaseUid: 'uid-sec-admin',
      name: 'Sec Admin',
      email: 'secadmin@example.com',
      preferredCurrency: 'INR',
      role: USER_ROLES.ADMIN,
    });

    setTokenVerifier(async (token) => {
      if (token === 'alpha') return { uid: 'uid-sec-a', email: 'alpha@example.com' };
      if (token === 'beta') return { uid: 'uid-sec-b', email: 'beta@example.com' };
      if (token === 'admin')
        return { uid: 'uid-sec-admin', email: 'secadmin@example.com' };
      throw new Error('Invalid token');
    });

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

  it('sets Helmet security headers and enforces CORS origin allowlist', async () => {
    const allowed = await request('/api/health', {
      origin: 'http://localhost:5173',
    });
    assert.equal(allowed.status, 200);
    assert.equal(
      allowed.headers.get('x-content-type-options'),
      'nosniff'
    );
    assert.equal(
      allowed.headers.get('access-control-allow-origin'),
      'http://localhost:5173'
    );

    const blocked = await request('/api/health', {
      origin: 'https://evil.example.com',
    });
    assert.equal(blocked.headers.get('access-control-allow-origin'), null);
  });

  it('neutralizes CSV formula injection characters (=, +, -, @) in exported reports', async () => {
    const now = new Date();
    const exp = await request('/api/expenses', {
      method: 'POST',
      token: 'alpha',
      body: {
        amount: 250,
        categoryId: 'cat-food',
        description: '=CMD|"/C calc"!A0',
        notes: '@SUM(1,2)',
        transactionDate: now.toISOString(),
        paymentMethod: 'UPI',
      },
    });
    assert.equal(exp.status, 201);

    const csvRes = await request('/api/analytics/report?format=csv', {
      token: 'alpha',
    });
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.body, /"'=CMD\|/);
    assert.match(csvRes.body, /"'@SUM\(1,2\)"/);
  });

  it('prevents cross-user IDOR on budgets, custom categories, and notifications', async () => {
    const now = new Date();
    const budget = await request('/api/budgets', {
      method: 'POST',
      token: 'alpha',
      body: {
        month: now.getUTCMonth() + 1,
        year: now.getUTCFullYear(),
        totalLimit: 5000,
      },
    });
    assert.equal(budget.status, 201);

    // Beta tries to modify Alpha's budget
    const betaPatchBudget = await request(
      `/api/budgets/${budget.body.data.id}`,
      {
        method: 'PATCH',
        token: 'beta',
        body: { totalLimit: 1 },
      }
    );
    assert.equal(betaPatchBudget.status, 404);

    // Alpha creates a custom category; Beta tries to edit it
    const customCat = await request('/api/categories', {
      method: 'POST',
      token: 'alpha',
      body: { name: 'Alpha Private Cat', color: '#2563EB' },
    });
    assert.equal(customCat.status, 201);

    const betaEditCat = await request(
      `/api/categories/${customCat.body.data.id}`,
      {
        method: 'PATCH',
        token: 'beta',
        body: { name: 'Hacked' },
      }
    );
    assert.equal(betaEditCat.status, 404);

    // Alpha triggers a monthly reminder notification; Beta cannot mark it read
    const alphaNotifs = await request('/api/notifications', { token: 'alpha' });
    const reminder = alphaNotifs.body.data.items.find(
      (n: any) => n.type === 'MONTHLY_REMINDER'
    );
    assert.ok(reminder);

    const betaMarkRead = await request(
      `/api/notifications/${reminder.id}/read`,
      { method: 'PATCH', token: 'beta' }
    );
    assert.equal(betaMarkRead.status, 404);
  });

  it('enriches admin feedback list with submitter name and email', async () => {
    const fb = await request('/api/feedback', {
      method: 'POST',
      token: 'alpha',
      body: {
        type: 'SUPPORT',
        subject: 'Help with category',
        message: 'Checking how custom categories appear in reports.',
      },
    });
    assert.equal(fb.status, 201);

    const adminFb = await request('/api/admin/feedback', { token: 'admin' });
    assert.equal(adminFb.status, 200);
    assert.equal(adminFb.body.data[0].userName, 'User Alpha');
    assert.equal(adminFb.body.data[0].userEmail, 'alpha@example.com');
  });
});
