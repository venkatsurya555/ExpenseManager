# Savings & Investment Integrations Architecture

ExpenseManager separates **Expense/Budget Tracking**, **Allocation Planning**, **Provider Onboarding**, and **Verified Investment Execution** across modular backend services.

> **Important Compliance Principle:** Live investment transactions are NEVER auto-executed without explicit user authorization and NEVER marked `SUCCESSFUL` without confirmed provider/webhook verification. When a commercial partner is not configured on the backend, ExpenseManager clearly displays an `ONBOARDING_REQUIRED` / official external launch state rather than simulating fake live trades.

---

## 1. Backend Module Layout

```text
backend/src/
  integrations/
    jar/
      jar.service.ts       # Partner status, config gate, HMAC webhook check
      jar.controller.ts    # GET /api/integrations/jar/status, POST /api/integrations/jar/webhook
    augmont/
      augmont.service.ts   # Gold (24K) & Silver (999) status, onboarding gate, HMAC check
      augmont.controller.ts
    zerodha/
      zerodha.service.ts   # Kite Connect v3 official OAuth URL, SHA-256 checksum, AES-256-GCM token storage
      zerodha.controller.ts
  services/metalRates/
    ibja.service.ts        # Authorized IBJA benchmark parser & health check
    augmont.service.ts     # Augmont live Buy/Sell quote validation & GST metadata
    rateScheduler.service.ts # IST-aware (12:35 / 18:35 IST) scheduler, TTL cache & retry policy
    rateAnalyzer.service.ts  # High/low/avg & directional analysis from persisted DB history
    priceCalculator.service.ts # Per-gram quantity estimator with 3% bullion GST breakdown
  controllers/
    metalRates.controller.ts
  routes/
    metalRates.routes.ts   # GET /api/savings/rates/{latest,gold,silver,history,analysis}, POST /api/savings/calculate
  savings/
    savings.service.ts     # Unspent budget calculation, Smart split engine, idempotent intent creation
    savings.controller.ts
    savings.routes.ts      # Authenticated + rate-limited /api/savings/* routes
  models/
    PreciousMetalRate.ts       # Latest cached metal rates (`precious_metal_rates`)
    PreciousMetalRateHistory.ts # Append-only deduplicated history (`precious_metal_rate_histories`)
    SavingsAllocation.ts   # Monthly unspent-budget allocation plans per user
    SavingsTransaction.ts  # Idempotent transaction ledger (PENDING|PROCESSING|SUCCESSFUL|FAILED|REVERSED)
    ProviderConnection.ts  # Encrypted OAuth token storage (AES-256-GCM)
```

---

## 2. Commercial Onboarding & Configuration Checklist

Add the following placeholders to `backend/.env` (never expose any secret to frontend bundles):

### A. Jar — Digital Gold Savings
- `JAR_API_KEY`
- `JAR_API_SECRET`
- `JAR_BASE_URL`
- `JAR_WEBHOOK_SECRET`
- **Requirement:** Complete Jar commercial partner onboarding and configure official API endpoints/contracts before enabling live buy/sell execution. Until active, the UI displays an official external link to `https://www.myjar.app/`.

### B. Augmont — 24K Gold & 999 Fine Silver
- `AUGMONT_API_KEY`
- `AUGMONT_API_SECRET`
- `AUGMONT_BASE_URL`
- `AUGMONT_WEBHOOK_SECRET`
- **Requirement:** Complete Augmont KYB bullion partner onboarding and activate both Gold (`24K 999`) and Silver (`999`) SKUs.

### C. Zerodha — Kite Connect v3 (Stocks & ETFs)
- `ZERODHA_API_KEY`
- `ZERODHA_API_SECRET`
- `ZERODHA_REDIRECT_URL`
- `SAVINGS_TOKEN_ENCRYPTION_KEY` (32+ char secret for AES-256-GCM access-token encryption)
- **Authentication Flow:** Official Kite Connect OAuth v3 (`https://kite.zerodha.com/connect/login?v=3&api_key=...`) and server-side SHA-256 checksum exchange (`api_key + request_token + api_secret`) against `https://api.kite.trade/session/token`.
- **Credential Prohibition:** Passwords, PINs, OTPs, and TOTP secrets are actively rejected (`400 BROKER_CREDENTIAL_FORBIDDEN`) and never stored.

### D. IBJA Official Gold & Silver Benchmark API
- `IBJA_API_TOKEN`
- `IBJA_API_BASE_URL`
- `METAL_RATES_CACHE_TTL_SECONDS` (default `300`)
- **Documentation & Subscription:** `https://www.indiagoldratesapi.com/Documentation.aspx` (subscription coordinated through IBJA).
- **Schedule & Caching:** Backend scheduler tracks IBJA morning (`~12:35 IST`) and evening (`~18:35 IST`) sessions in `Asia/Kolkata`, persists validated snapshots to `precious_metal_rates` + append-only `precious_metal_rate_histories`, and serves React Query clients from cache with explicit stale-data warnings if upstream fails or keys are unconfigured.

---

## 3. Security & Accounting Controls

1. **Explicit Consent Gate:** `POST /api/savings/transactions` strictly requires `explicitConsent: true` and `riskAcknowledged: true` in Zod validation.
2. **Idempotency Protection:** Every investment intent carries an `idempotencyKey` indexed uniquely on `{ userId, idempotencyKey }` in MongoDB & InMemory store to prevent duplicate orders.
3. **Webhook Signature Verification:** Partner webhooks validate `x-jar-signature` / `x-augmont-signature` with HMAC-SHA256 + `crypto.timingSafeEqual` before transitioning transaction statuses.
4. **Paper Gains vs. Cash Separation:** Portfolio holdings aggregate only `SUCCESSFUL` transactions, cleanly separating `investedAmount`, `currentMarketValue`, `realizedPnl`, `unrealizedPnl`, and `withdrawableBalance`.
