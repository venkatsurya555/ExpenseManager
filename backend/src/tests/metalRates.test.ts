import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../app.js';
import { setTokenVerifier } from '../middleware/auth.js';
import { InMemoryDataStore, setDataStore } from '../services/dataStore.js';
import {
  buildIbjaRequestUrl,
  normalizeIbjaSessionRecord,
  validateIbjaRateItems,
} from '../services/metalRates/ibja.service.js';
import { analyzeMetalRateHistory } from '../services/metalRates/rateAnalyzer.service.js';
import { stopMetalRateScheduler } from '../services/metalRates/rateScheduler.service.js';

describe('Automated Gold & Silver Rate System Integration & Reliability Tests', () => {
  let baseUrl = '';
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  let store: InMemoryDataStore;
  const token = 'token-metals-alice';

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
    return { status: res.status, body: text ? JSON.parse(text) : null };
  }

  before(async () => {
    store = new InMemoryDataStore();
    setDataStore(store);

    setTokenVerifier(async (bearer) => {
      if (bearer === token) {
        return {
          uid: 'uid-metals-alice',
          email: 'alice.metals@example.com',
          name: 'Alice Bullion',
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

    await request('/api/auth/register', {
      method: 'POST',
      token,
      body: { name: 'Alice Bullion', preferredCurrency: 'INR' },
    });
  });

  after(async () => {
    stopMetalRateScheduler();
    setTokenVerifier(null);
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('rejects unauthenticated requests and never fabricates live rates when feeds are unconfigured', async () => {
    const unauth = await request('/api/savings/rates/latest');
    assert.equal(unauth.status, 401);

    const latest = await request('/api/savings/rates/latest', { token });
    assert.equal(latest.status, 200);
    assert.equal(latest.body.data.timezone, 'Asia/Kolkata');
    assert.equal(latest.body.data.feeds.ibja.status, 'ONBOARDING_REQUIRED');
    assert.equal(latest.body.data.feeds.augmont.status, 'ONBOARDING_REQUIRED');
    assert.equal(latest.body.data.cache.isStale, true);
    assert.equal(latest.body.data.silver999PerGram, null);
    assert.equal(latest.body.data.silver999PerKg, null);

    const emptyCalc = await request('/api/savings/calculate', {
      method: 'POST',
      token,
      body: { amountInr: 5000, metalType: 'GOLD', purity: '999' },
    });
    assert.equal(emptyCalc.status, 200);
    assert.equal(emptyCalc.body.data.dataAvailable, false);
    assert.equal(emptyCalc.body.data.isEstimate, true);
  });

  it('validates IBJA rate payloads strictly and blocks malformed currencies or mixed units', () => {
    const validated = validateIbjaRateItems([
      {
        metalType: 'GOLD',
        purity: '999',
        price: 7500,
        currency: 'INR',
        unit: 'GRAM',
        publishedAt: '2026-11-28T07:00:00.000Z',
      },
      // Invalid: Gold cannot be stored in KG unit
      {
        metalType: 'GOLD',
        purity: '999',
        price: 7500000,
        currency: 'INR',
        unit: 'KG',
        publishedAt: '2026-11-28T07:00:00.000Z',
      },
      // Invalid: negative rate
      {
        metalType: 'SILVER',
        purity: '999',
        price: -95,
        currency: 'INR',
        unit: 'GRAM',
        publishedAt: '2026-11-28T07:00:00.000Z',
      },
      // Valid silver kg
      {
        metalType: 'SILVER',
        purity: '999',
        price: 94500,
        currency: 'INR',
        unit: 'KG',
        publishedAt: '2026-11-28T07:00:00.000Z',
      },
    ]);

    assert.equal(validated.length, 2);
    assert.equal(validated[0].metalType, 'GOLD');
    assert.equal(validated[0].unit, 'GRAM');
    assert.equal(validated[1].metalType, 'SILVER');
    assert.equal(validated[1].unit, 'KG');

    // Official ibjarates.com 10g gold & 1kg silver normalization check
    const normalized = normalizeIbjaSessionRecord({
      Date: '2026-11-28T13:00:00.000Z',
      Gold999: 126299,
      Gold916: 115690,
      Gold750: 94724,
      Gold585: 73885,
      Silver999: 154300,
    });
    assert.equal(normalized.find((r) => r.purity === '999' && r.metalType === 'GOLD')?.price, 12629.9);
    assert.equal(normalized.find((r) => r.purity === '916')?.price, 11569);
    assert.equal(normalized.find((r) => r.purity === '750')?.price, 9472.4);
    assert.equal(normalized.find((r) => r.purity === '585')?.price, 7388.5);
    assert.equal(normalized.find((r) => r.metalType === 'SILVER' && r.unit === 'KG')?.price, 154300);
    assert.equal(normalized.find((r) => r.metalType === 'SILVER' && r.unit === 'GRAM')?.price, 154.3);

    const prevToken = process.env.IBJA_API_TOKEN;
    process.env.IBJA_API_TOKEN = 'test-ibja-token';
    try {
      const reqUrl = buildIbjaRequestUrl(new Date('2026-11-28T10:00:00.000Z'));
      assert.ok(reqUrl.startsWith('https://ibjarates.com/API/GoldRates/'));
      assert.ok(reqUrl.includes('ACCESS_TOKEN=test-ibja-token'));
      assert.ok(reqUrl.includes('START_DATE=28%2F11%2F2026'));
    } finally {
      if (prevToken !== undefined) process.env.IBJA_API_TOKEN = prevToken;
      else delete process.env.IBJA_API_TOKEN;
    }
  });

  it('archives immutable history without duplicates and serves accurate analysis & estimates', async () => {
    const t1 = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
    const t2 = new Date().toISOString();

    await store.recordMetalRateSnapshots([
      {
        metalType: 'GOLD',
        purity: '999',
        price: 7200,
        currency: 'INR',
        unit: 'GRAM',
        source: 'IBJA',
        rateType: 'BENCHMARK',
        publishedAt: t1,
        fetchedAt: t1,
      },
      {
        metalType: 'GOLD',
        purity: '999',
        price: 7560,
        currency: 'INR',
        unit: 'GRAM',
        source: 'IBJA',
        rateType: 'BENCHMARK',
        publishedAt: t2,
        fetchedAt: t2,
      },
      // Duplicate t2 snapshot must be ignored cleanly in history
      {
        metalType: 'GOLD',
        purity: '999',
        price: 7560,
        currency: 'INR',
        unit: 'GRAM',
        source: 'IBJA',
        rateType: 'BENCHMARK',
        publishedAt: t2,
        fetchedAt: t2,
      },
      {
        metalType: 'SILVER',
        purity: '999',
        price: 95,
        currency: 'INR',
        unit: 'GRAM',
        source: 'IBJA',
        rateType: 'BENCHMARK',
        publishedAt: t2,
        fetchedAt: t2,
      },
      {
        metalType: 'SILVER',
        purity: '999',
        price: 95000,
        currency: 'INR',
        unit: 'KG',
        source: 'IBJA',
        rateType: 'BENCHMARK',
        publishedAt: t2,
        fetchedAt: t2,
      },
    ]);

    const analysis = await analyzeMetalRateHistory({
      metalType: 'GOLD',
      purity: '999',
      unit: 'GRAM',
      period: '30D',
    });
    assert.equal(analysis.dataAvailable, true);
    assert.equal(analysis.history.length, 2);
    assert.equal(analysis.currentPrice, 7560);
    assert.equal(analysis.previousPrice, 7200);
    assert.equal(analysis.absoluteChange, 360);
    assert.equal(analysis.percentChange, 5);
    assert.equal(analysis.direction, 'UP');
    assert.equal(analysis.highPrice, 7560);
    assert.equal(analysis.lowPrice, 7200);
    assert.equal(analysis.averagePrice, 7380);

    const goldRes = await request('/api/savings/rates/gold', { token });
    assert.equal(goldRes.status, 200);
    assert.equal(goldRes.body.data.purities['999'].price, 7560);

    const silverRes = await request('/api/savings/rates/silver', { token });
    assert.equal(silverRes.status, 200);
    assert.equal(silverRes.body.data.perGram.price, 95);
    assert.equal(silverRes.body.data.perKg.price, 95000);

    const calcRes = await request('/api/savings/calculate', {
      method: 'POST',
      token,
      body: { amountInr: 10300, metalType: 'GOLD', purity: '999' },
    });
    assert.equal(calcRes.status, 200);
    assert.equal(calcRes.body.data.dataAvailable, true);
    assert.equal(calcRes.body.data.isEstimate, true);
    assert.equal(calcRes.body.data.gstPercent, 3);
    assert.equal(calcRes.body.data.netMetalInvestmentInr, 10000);
    assert.equal(calcRes.body.data.gstAmountInr, 300);
    assert.equal(calcRes.body.data.estimatedQuantityGrams, 1.3228);
  });
});
