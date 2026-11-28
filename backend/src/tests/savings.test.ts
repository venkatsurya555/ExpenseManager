import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../app.js';
import { setTokenVerifier } from '../middleware/auth.js';
import { InMemoryDataStore, setDataStore } from '../services/dataStore.js';
import { decryptSensitiveToken, encryptSensitiveToken, verifyHmacSha256Signature } from '../utils/crypto.js';

describe('Savings & Investment Module Integration & Security Tests', () => {
  let baseUrl = '';
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  let store: InMemoryDataStore;

  const token = 'token-savings-alice';

  async function request(
    path: string,
    options: {
      method?: string;
      token?: string;
      body?: unknown;
      headers?: Record<string, string>;
    } = {}
  ) {
    const headers: Record<string, string> = { ...(options.headers ?? {}) };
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
    return { status: res.status, body: json };
  }

  before(async () => {
    store = new InMemoryDataStore();
    setDataStore(store);

    setTokenVerifier(async (bearer) => {
      if (bearer === token) {
        return {
          uid: 'uid-savings-alice',
          email: 'alice.savings@example.com',
          name: 'Alice Saver',
        };
      }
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

    // Register user
    await request('/api/auth/register', {
      method: 'POST',
      token,
      body: { name: 'Alice Saver', preferredCurrency: 'INR' },
    });

    const now = new Date();
    const month = now.getUTCMonth() + 1;
    const year = now.getUTCFullYear();

    // Seed ₹25,000 budget and ₹20,000 expenses -> ₹5,000 unspent
    const budgetRes = await request('/api/budgets', {
      method: 'POST',
      token,
      body: { month, year, totalLimit: 25000, categoryLimits: [] },
    });
    assert.equal(budgetRes.status, 201);

    const expRes = await request('/api/expenses', {
      method: 'POST',
      token,
      body: {
        amount: 20000,
        categoryId: 'cat-food',
        description: 'Monthly Grocery & Dining Total',
        transactionDate: new Date(Date.UTC(year, month - 1, 5)).toISOString(),
        paymentMethod: 'UPI',
      },
    });
    assert.equal(expRes.status, 201);
  });

  after(async () => {
    setTokenVerifier(null);
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('computes unspent budget accurately and provides non-binding smart suggestions', async () => {
    const dash = await request('/api/savings/dashboard', { token });
    assert.equal(dash.status, 200);
    assert.equal(dash.body.data.monthlyBudget, 25000);
    assert.equal(dash.body.data.totalExpenses, 20000);
    assert.equal(dash.body.data.unspentBudget, 5000);

    // Providers report ONBOARDING_REQUIRED when partner keys aren't configured
    const jar = dash.body.data.providers.find((p: any) => p.provider === 'JAR');
    assert.equal(jar.integrationState, 'ONBOARDING_REQUIRED');
    assert.equal(jar.requiresCommercialOnboarding, true);

    const sugg = await request('/api/savings/suggestions?strategy=BALANCED', {
      token,
    });
    assert.equal(sugg.status, 200);
    assert.equal(sugg.body.data.requiresExplicitConfirmation, true);
    assert.deepEqual(sugg.body.data.allocations, {
      JAR_GOLD: 1000,
      GOLD: 1000,
      SILVER: 1000,
      STOCKS: 2000,
    });
  });

  it('persists manual allocation plans and rejects allocations exceeding unspent budget', async () => {
    const now = new Date();
    const month = now.getUTCMonth() + 1;
    const year = now.getUTCFullYear();

    const over = await request('/api/savings/allocations', {
      method: 'PUT',
      token,
      body: {
        month,
        year,
        monthlyIncome: 30000,
        allocations: { JAR_GOLD: 2000, GOLD: 2000, SILVER: 1000, STOCKS: 1000 },
        mode: 'MANUAL',
      },
    });
    assert.equal(over.status, 400);
    assert.equal(over.body.error.code, 'ALLOCATION_EXCEEDS_UNSPENT_BUDGET');

    const ok = await request('/api/savings/allocations', {
      method: 'PUT',
      token,
      body: {
        month,
        year,
        monthlyIncome: 30000,
        allocations: { JAR_GOLD: 1000, GOLD: 1000, SILVER: 1000, STOCKS: 2000 },
        mode: 'MANUAL',
      },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.allocations.STOCKS, 2000);
    assert.equal(ok.body.data.monthlyIncome, 30000);
  });

  it('enforces explicit user consent and never fakes provider execution when onboarding is pending', async () => {
    const noConsent = await request('/api/savings/transactions', {
      method: 'POST',
      token,
      body: {
        provider: 'JAR',
        category: 'JAR_GOLD',
        type: 'BUY',
        amount: 1000,
        idempotencyKey: 'idem-key-00000001',
        explicitConsent: false,
        riskAcknowledged: true,
      },
    });
    assert.equal(noConsent.status, 400);

    const unconfiguredProvider = await request('/api/savings/transactions', {
      method: 'POST',
      token,
      body: {
        provider: 'JAR',
        category: 'JAR_GOLD',
        type: 'BUY',
        amount: 1000,
        idempotencyKey: 'idem-key-00000002',
        explicitConsent: true,
        riskAcknowledged: true,
      },
    });
    assert.equal(unconfiguredProvider.status, 422);
    assert.equal(unconfiguredProvider.body.error.code, 'PROVIDER_ONBOARDING_REQUIRED');
  });

  it('rejects broker password/OTP/TOTP fields and encrypts sensitive tokens with AES-256-GCM', async () => {
    const badBrokerPayload = await request('/api/integrations/zerodha/oauth/callback', {
      method: 'POST',
      token,
      body: { requestToken: 'req_123', password: 'never-send-this', totp: '123456' },
    });
    assert.equal(badBrokerPayload.status, 400);
    assert.equal(badBrokerPayload.body.error.code, 'BROKER_CREDENTIAL_FORBIDDEN');

    // Verify encryption fails closed without server key configured
    const prevKey = process.env.SAVINGS_TOKEN_ENCRYPTION_KEY;
    delete process.env.SAVINGS_TOKEN_ENCRYPTION_KEY;
    assert.throws(
      () => encryptSensitiveToken('kite_secret_access_token_xyz'),
      /SAVINGS_TOKEN_ENCRYPTION_KEY/
    );

    // Configure server key and verify AES-256-GCM encryption roundtrip
    process.env.SAVINGS_TOKEN_ENCRYPTION_KEY = 'unit-test-encryption-key-32-bytes!';
    try {
      const encrypted = encryptSensitiveToken('kite_secret_access_token_xyz');
      assert.ok(!encrypted.includes('kite_secret_access_token_xyz'));
      assert.equal(decryptSensitiveToken(encrypted), 'kite_secret_access_token_xyz');
    } finally {
      if (prevKey !== undefined) {
        process.env.SAVINGS_TOKEN_ENCRYPTION_KEY = prevKey;
      } else {
        delete process.env.SAVINGS_TOKEN_ENCRYPTION_KEY;
      }
    }
  });

  it('enforces idempotency deduplication and HMAC-SHA256 webhook verification', async () => {
    const alice = await store.findUserByFirebaseUid('uid-savings-alice');
    assert.ok(alice);

    const idemKey = 'idem-dedupe-check-999';
    const nowIso = new Date().toISOString();
    const tx1 = await store.createSavingsTransaction({
      userId: alice.id,
      provider: 'JAR',
      category: 'JAR_GOLD',
      type: 'BUY',
      amount: 1000,
      currency: 'INR',
      assetQuantity: 0.1336,
      unitLabel: 'GRAMS',
      pricePerUnit: 7485,
      idempotencyKey: idemKey,
      status: 'PENDING',
      providerReferenceId: 'ref-jar-verify-1',
      consentConfirmedAt: nowIso,
      riskAcknowledgedAt: nowIso,
      executionChannel: 'PARTNER_API',
    });
    const tx2 = await store.createSavingsTransaction({
      userId: alice.id,
      provider: 'JAR',
      category: 'JAR_GOLD',
      type: 'BUY',
      amount: 1000,
      currency: 'INR',
      assetQuantity: 0.1336,
      unitLabel: 'GRAMS',
      pricePerUnit: 7485,
      idempotencyKey: idemKey,
      status: 'PENDING',
      providerReferenceId: 'ref-jar-verify-2',
      consentConfirmedAt: nowIso,
      riskAcknowledgedAt: nowIso,
      executionChannel: 'PARTNER_API',
    });
    assert.equal(tx1.id, tx2.id);

    // Unverified PENDING transaction must NOT accrue invested holdings
    const beforeWebhook = await request('/api/savings/dashboard', { token });
    assert.equal(beforeWebhook.body.data.summary.totalInvestedAmount, 0);

    // Forged webhook must be rejected with 401
    const forgedWebhook = await request('/api/integrations/jar/webhook', {
      method: 'POST',
      headers: { 'x-jar-signature': 'deadbeef' },
      body: { providerReferenceId: 'ref-jar-verify-1', status: 'SUCCESSFUL' },
    });
    assert.equal(forgedWebhook.status, 401);

    // Timing-safe HMAC helper check
    const raw = JSON.stringify({ providerReferenceId: 'ref-jar-verify-1', status: 'SUCCESSFUL' });
    const secret = 'test-hmac-secret-123';
    const sig = crypto.createHmac('sha256', secret).update(raw).digest('hex');
    assert.equal(verifyHmacSha256Signature(raw, sig, secret), true);
    assert.equal(verifyHmacSha256Signature(raw, 'badhex', secret), false);
  });
});
