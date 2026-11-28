import { USER_ROLES } from '@expensemanager/shared';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../app.js';
import { setTokenVerifier } from '../middleware/auth.js';
import { InMemoryDataStore, setDataStore } from '../services/dataStore.js';

describe('Phase 9 Analytics, Monthly Reminders & Admin Overview Charts', () => {
  let baseUrl = '';
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  let store: InMemoryDataStore;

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
    return { status: res.status, body: (await res.json()) as any };
  }

  before(async () => {
    store = new InMemoryDataStore();
    setDataStore(store);

    await store.createUser({
      firebaseUid: 'uid-p9-user',
      name: 'Reminder User',
      email: 'p9user@example.com',
      preferredCurrency: 'INR',
      role: USER_ROLES.USER,
    });

    await store.createUser({
      firebaseUid: 'uid-p9-admin',
      name: 'Admin User',
      email: 'p9admin@example.com',
      preferredCurrency: 'INR',
      role: USER_ROLES.ADMIN,
    });

    setTokenVerifier(async (token) => {
      if (token === 'p9-user') {
        return { uid: 'uid-p9-user', email: 'p9user@example.com' };
      }
      if (token === 'p9-admin') {
        return { uid: 'uid-p9-admin', email: 'p9admin@example.com' };
      }
      throw new Error('Invalid');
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

  it('creates one deduplicated monthly budget reminder per month', async () => {
    const first = await request('/api/notifications', { token: 'p9-user' });
    assert.equal(first.status, 200);
    const reminders1 = first.body.data.items.filter(
      (n: any) => n.type === 'MONTHLY_REMINDER'
    );
    assert.equal(reminders1.length, 1);

    const second = await request('/api/notifications', { token: 'p9-user' });
    assert.equal(second.status, 200);
    const reminders2 = second.body.data.items.filter(
      (n: any) => n.type === 'MONTHLY_REMINDER'
    );
    assert.equal(reminders2.length, 1);
  });

  it('triggers EXCEEDED alert if budget is lowered below existing spending', async () => {
    const now = new Date();
    const exp = await request('/api/expenses', {
      method: 'POST',
      token: 'p9-user',
      body: {
        amount: 1200,
        categoryId: 'cat-food',
        description: 'Existing expense',
        transactionDate: now.toISOString(),
        paymentMethod: 'UPI',
      },
    });
    assert.equal(exp.status, 201);

    const budget = await request('/api/budgets', {
      method: 'POST',
      token: 'p9-user',
      body: {
        month: now.getUTCMonth() + 1,
        year: now.getUTCFullYear(),
        totalLimit: 1000,
      },
    });
    assert.equal(budget.status, 201);

    const notifs = await request('/api/notifications', { token: 'p9-user' });
    assert.ok(
      notifs.body.data.items.some((n: any) => n.type === 'BUDGET_EXCEEDED')
    );
  });

  it('returns live userGrowth and dailyTransactions in admin overview', async () => {
    const ov = await request('/api/admin/overview', { token: 'p9-admin' });
    assert.equal(ov.status, 200);
    assert.equal(ov.body.data.userGrowth.length, 6);
    assert.equal(ov.body.data.dailyTransactions.length, 7);
    assert.equal(ov.body.data.totalTransactions, 1);
  });
});
