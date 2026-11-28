import { USER_ROLES } from '@expensemanager/shared';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../app.js';
import { setTokenVerifier, type DecodedAuthToken } from '../middleware/auth.js';
import { InMemoryDataStore, setDataStore } from '../services/dataStore.js';

describe('ExpenseManager Phase 5 REST API Integration Tests', () => {
  let baseUrl = '';
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  let store: InMemoryDataStore;

  const tokenMap: Record<string, DecodedAuthToken> = {
    'token-user-a': {
      uid: 'uid-user-a',
      email: 'alice@example.com',
      name: 'Alice',
    },
    'token-user-b': {
      uid: 'uid-user-b',
      email: 'bob@example.com',
      name: 'Bob',
    },
    'token-admin': {
      uid: 'uid-admin-1',
      email: 'admin@expensemanager.app',
      name: 'Admin Priya',
    },
  };

  async function request(
    path: string,
    options: { method?: string; token?: string; body?: unknown } = {}
  ) {
    const headers: Record<string, string> = {};
    if (options.token) headers.Authorization = `Bearer ${options.token}`;
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
    return { status: res.status, headers: res.headers, body: json };
  }

  before(async () => {
    store = new InMemoryDataStore();
    setDataStore(store);

    // Seed one trusted server-side ADMIN directly in the store
    await store.createUser({
      firebaseUid: 'uid-admin-1',
      name: 'Admin Priya',
      email: 'admin@expensemanager.app',
      preferredCurrency: 'INR',
      role: USER_ROLES.ADMIN,
    });

    setTokenVerifier(async (token) => {
      const match = tokenMap[token];
      if (!match) throw new Error('Invalid token');
      return match;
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

  it('GET /api/health returns 200 OK', async () => {
    const res = await request('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'ok');
  });

  it('rejects unauthenticated access to protected endpoints', async () => {
    const res = await request('/api/expenses');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('registers users and strips/ignores any client-supplied ADMIN role', async () => {
    const regA = await request('/api/auth/register', {
      method: 'POST',
      token: 'token-user-a',
      body: { name: 'Alice', preferredCurrency: 'INR', role: 'ADMIN' },
    });
    assert.equal(regA.status, 201);
    assert.equal(regA.body.data.role, 'USER');

    const regB = await request('/api/auth/register', {
      method: 'POST',
      token: 'token-user-b',
      body: { name: 'Bob', preferredCurrency: 'USD' },
    });
    assert.equal(regB.status, 201);
    assert.equal(regB.body.data.role, 'USER');
  });

  it('validates expense inputs and blocks invalid payloads', async () => {
    const bad = await request('/api/expenses', {
      method: 'POST',
      token: 'token-user-a',
      body: { amount: -50, description: '' },
    });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error.code, 'VALIDATION_ERROR');
  });

  it('creates budget, triggers deduplicated 80% alert, and isolates user ownership', async () => {
    const now = new Date();
    const month = now.getUTCMonth() + 1;
    const year = now.getUTCFullYear();

    const budgetRes = await request('/api/budgets', {
      method: 'POST',
      token: 'token-user-a',
      body: { month, year, totalLimit: 1000, categoryLimits: [] },
    });
    assert.equal(budgetRes.status, 201);

    const todayIso = now.toISOString();
    // 85% spend -> triggers 80_PERCENT alert once
    const exp1 = await request('/api/expenses', {
      method: 'POST',
      token: 'token-user-a',
      body: {
        amount: 850,
        categoryId: 'cat-food',
        description: 'Monthly groceries',
        transactionDate: todayIso,
        paymentMethod: 'UPI',
      },
    });
    assert.equal(exp1.status, 201);

    // Another small spend still in 80-99% -> must NOT duplicate 80_PERCENT alert
    const exp2 = await request('/api/expenses', {
      method: 'POST',
      token: 'token-user-a',
      body: {
        amount: 50,
        categoryId: 'cat-food',
        description: 'Coffee',
        transactionDate: todayIso,
        paymentMethod: 'CASH',
      },
    });
    assert.equal(exp2.status, 201);

    const notifs = await request('/api/notifications', {
      token: 'token-user-a',
    });
    assert.equal(notifs.status, 200);
    const budget80Alerts = notifs.body.data.items.filter(
      (n: any) => n.type === 'BUDGET_80'
    );
    assert.equal(budget80Alerts.length, 1);

    // IDOR check: Bob cannot read or delete Alice's expense
    const aliceExpId = exp1.body.data.id;
    const bobRead = await request(`/api/expenses/${aliceExpId}`, {
      token: 'token-user-b',
    });
    assert.equal(bobRead.status, 404);

    const bobDelete = await request(`/api/expenses/${aliceExpId}`, {
      method: 'DELETE',
      token: 'token-user-b',
    });
    assert.equal(bobDelete.status, 404);
  });

  it('exports monthly CSV report and computes dashboard summary', async () => {
    const dash = await request('/api/analytics/dashboard', {
      token: 'token-user-a',
    });
    assert.equal(dash.status, 200);
    assert.equal(dash.body.data.totalSpent, 900);
    assert.equal(dash.body.data.utilizationPercent, 90);

    const csvRes = await request('/api/analytics/report?format=csv', {
      token: 'token-user-a',
    });
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers.get('content-type') ?? '', /text\/csv/);
    assert.match(csvRes.body, /Monthly groceries/);
  });

  it('enforces RBAC: blocks normal users from admin routes and allows admins', async () => {
    const userOnAdmin = await request('/api/admin/overview', {
      token: 'token-user-a',
    });
    assert.equal(userOnAdmin.status, 403);
    assert.equal(userOnAdmin.body.error.code, 'FORBIDDEN');

    const adminOverview = await request('/api/admin/overview', {
      token: 'token-admin',
    });
    assert.equal(adminOverview.status, 200);
    assert.equal(adminOverview.body.data.users.total, 3);
  });

  it('allows admin to suspend a user, logs audit entry, and blocks suspended user', async () => {
    const usersList = await request('/api/admin/users', {
      token: 'token-admin',
    });
    const bob = usersList.body.data.find(
      (u: any) => u.email === 'bob@example.com'
    );
    assert.ok(bob);

    const suspendRes = await request(`/api/admin/users/${bob.id}/status`, {
      method: 'PATCH',
      token: 'token-admin',
      body: { status: 'SUSPENDED', reason: 'Test suspension' },
    });
    assert.equal(suspendRes.status, 200);
    assert.equal(suspendRes.body.data.status, 'SUSPENDED');

    // Bob's next API call is immediately blocked
    const bobBlocked = await request('/api/users/me', {
      token: 'token-user-b',
    });
    assert.equal(bobBlocked.status, 403);
    assert.equal(bobBlocked.body.error.code, 'ACCOUNT_RESTRICTED');

    // Audit log recorded
    const logs = await request('/api/admin/activity-logs', {
      token: 'token-admin',
    });
    assert.equal(logs.status, 200);
    assert.ok(
      logs.body.data.some((l: any) => l.action === 'USER_SUSPENDED')
    );
  });
});
