import { USER_ROLES } from '@expensemanager/shared';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../app.js';
import { setTokenVerifier } from '../middleware/auth.js';
import { InMemoryDataStore, setDataStore } from '../services/dataStore.js';

describe('Mandatory Budget Onboarding, DigiGold Integration & Admin Overview Stats', () => {
  let baseUrl = '';
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  let store: InMemoryDataStore;
  let foodCatId = '';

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

    const newUser = await store.createUser({
      firebaseUid: 'uid-onboard-user',
      name: 'New Onboarding User',
      email: 'onboarduser@example.com',
      preferredCurrency: 'INR',
      role: USER_ROLES.USER,
    });

    await store.createUser({
      firebaseUid: 'uid-onboard-admin',
      name: 'Platform Admin',
      email: 'onboardadmin@example.com',
      preferredCurrency: 'INR',
      role: USER_ROLES.ADMIN,
    });

    const cats = await store.listCategoriesForUser(newUser.id);
    foodCatId = cats[0].id;

    setTokenVerifier(async (token) => {
      if (token === 'user-token') {
        return { uid: 'uid-onboard-user', email: 'onboarduser@example.com' };
      }
      if (token === 'admin-token') {
        return { uid: 'uid-onboard-admin', email: 'onboardadmin@example.com' };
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
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('starts a newly registered user with onboardingCompleted = false', async () => {
    const res = await request('/api/users/me', { token: 'user-token' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.onboardingCompleted, false);
  });

  it('rejects onboarding budget when category allocations exceed monthly spending limit', async () => {
    const now = new Date();
    const res = await request('/api/budgets/onboarding', {
      method: 'POST',
      token: 'user-token',
      body: {
        month: now.getUTCMonth() + 1,
        year: now.getUTCFullYear(),
        totalLimit: 20000,
        categoryLimits: [{ categoryId: foodCatId, limit: 25000 }],
      },
    });
    assert.equal(res.status, 400);

    const me = await request('/api/users/me', { token: 'user-token' });
    assert.equal(me.body.data.onboardingCompleted, false);
  });

  it('completes onboarding with valid split and sets onboardingCompleted = true + master monthlySpendingLimit', async () => {
    const now = new Date();
    const res = await request('/api/budgets/onboarding', {
      method: 'POST',
      token: 'user-token',
      body: {
        month: now.getUTCMonth() + 1,
        year: now.getUTCFullYear(),
        totalLimit: 20000,
        categoryLimits: [{ categoryId: foodCatId, limit: 6000 }],
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.budget.totalLimit, 20000);
    assert.equal(res.body.data.budget.totalAllocated, 6000);
    assert.equal(res.body.data.budget.unallocatedAmount, 14000);
    assert.equal(res.body.data.user.onboardingCompleted, true);
    assert.equal(res.body.data.user.monthlySpendingLimit, 20000);

    // Master monthly limit remains unchanged after expenses and syncs with analytics & budgets
    const expRes = await request('/api/expenses', {
      method: 'POST',
      token: 'user-token',
      body: {
        amount: 500,
        categoryId: foodCatId,
        description: 'Dinner',
        transactionDate: new Date().toISOString().slice(0, 10),
        paymentMethod: 'UPI',
      },
    });
    assert.equal(expRes.status, 201);

    const dashRes = await request('/api/analytics/dashboard', {
      token: 'user-token',
    });
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.data.totalBudget, 20000);
    assert.equal(dashRes.body.data.totalSpent, 500);
    assert.equal(dashRes.body.data.remainingBalance, 19500);

    // Reject lowering limit below existing category allocations without auto-modifying them
    const budgetId = res.body.data.budget.id;
    const rejectLower = await request(`/api/budgets/${budgetId}`, {
      method: 'PATCH',
      token: 'user-token',
      body: { totalLimit: 4000 },
    });
    assert.equal(rejectLower.status, 400);

    const meAfterFailed = await request('/api/users/me', {
      token: 'user-token',
    });
    assert.equal(meAfterFailed.body.data.monthlySpendingLimit, 20000);
  });

  it('exposes DigiGold status with official URLs and zero fabricated prices', async () => {
    const res = await request('/api/integrations/digigold/status', {
      token: 'user-token',
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.provider, 'DIGIGOLD');
    assert.equal(res.body.data.status, 'ONBOARDING_REQUIRED');
    assert.equal(res.body.data.buyGoldUrl, 'https://www.digigold.com/buygold');
    assert.equal(res.body.data.buySilverUrl, 'https://www.digigold.com/buysilver');
    assert.equal(res.body.data.sipUrl, 'https://www.digigold.com/sip');
    assert.equal(res.body.data.goldQuote, null);
    assert.equal(res.body.data.silverQuote, null);
  });

  it('logs failed DigiGold webhooks and exposes real metrics in admin overview', async () => {
    const webhookRes = await request('/api/integrations/digigold/webhook', {
      method: 'POST',
      body: {
        providerReferenceId: 'dg-ref-1234',
        status: 'FAILED',
      },
    });
    assert.equal(webhookRes.status, 401);

    const adminRes = await request('/api/admin/overview', {
      token: 'admin-token',
    });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.body.data.users.completedOnboarding, 1);
    assert.equal(adminRes.body.data.users.pendingOnboarding, 1);
    assert.equal(adminRes.body.data.digigoldIntegration.status, 'ONBOARDING_REQUIRED');
    assert.equal(adminRes.body.data.budgetUsageStats.totalBudgetsConfigured, 1);
    assert.ok(adminRes.body.data.failedIntegrationRequests.length >= 1);
  });
});
