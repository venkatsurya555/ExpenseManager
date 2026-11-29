import dotenv from 'dotenv';

dotenv.config();

const parseCorsOrigins = (raw: string | undefined): string[] => {
  if (!raw) {
    return ['http://localhost:5173', 'http://localhost:5174'];
  }
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGINS),
  mongodbUri: process.env.MONGODB_URI || '',
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
  firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
  firebasePrivateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  // Savings & Investment Provider Configuration Placeholders (Server-side only)
  jarApiKey: process.env.JAR_API_KEY || '',
  jarApiSecret: process.env.JAR_API_SECRET || '',
  jarBaseUrl: process.env.JAR_BASE_URL || '',
  jarWebhookSecret: process.env.JAR_WEBHOOK_SECRET || '',
  augmontApiKey: process.env.AUGMONT_API_KEY || '',
  augmontApiSecret: process.env.AUGMONT_API_SECRET || '',
  augmontBaseUrl: process.env.AUGMONT_BASE_URL || '',
  augmontWebhookSecret: process.env.AUGMONT_WEBHOOK_SECRET || '',
  zerodhaApiKey: process.env.ZERODHA_API_KEY || '',
  zerodhaApiSecret: process.env.ZERODHA_API_SECRET || '',
  zerodhaRedirectUrl: process.env.ZERODHA_REDIRECT_URL || '',
  savingsTokenEncryptionKey: process.env.SAVINGS_TOKEN_ENCRYPTION_KEY || '',
  // Precious Metal Rate Feeds (IBJA & Augmont)
  ibjaApiToken: process.env.IBJA_API_TOKEN || '',
  ibjaApiBaseUrl: process.env.IBJA_API_BASE_URL || '',
  metalRatesCacheTtlSeconds: Number(process.env.METAL_RATES_CACHE_TTL_SECONDS) || 300,
  // DigiGold Partner Integration Placeholders (Server-side only)
  digigoldApiKey: process.env.DIGIGOLD_API_KEY || '',
  digigoldApiSecret: process.env.DIGIGOLD_API_SECRET || '',
  digigoldBaseUrl: process.env.DIGIGOLD_BASE_URL || '',
  digigoldWebhookSecret: process.env.DIGIGOLD_WEBHOOK_SECRET || '',
} as const;
