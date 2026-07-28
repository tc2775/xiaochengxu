const INSECURE_JWT_SECRETS = new Set([
  '',
  '88bi8-crm-jwt-secret-example',
  'changeme',
  'secret',
  'jwt-secret',
]);

function resolveJwtSecret(nodeEnv: string) {
  const secret = (process.env.JWT_SECRET || '').trim();
  const insecure = !secret || INSECURE_JWT_SECRETS.has(secret);

  if (nodeEnv === 'production' && insecure) {
    throw new Error(
      'Fatal: JWT_SECRET is missing or uses an insecure default. Set a strong JWT_SECRET for production.',
    );
  }

  // Development-only fallback so local setup still works with .env.example
  return secret || '88bi8-crm-jwt-secret-example';
}

function resolveCorsOrigin(nodeEnv: string) {
  const origin = (process.env.CORS_ORIGIN || 'http://localhost:5173').trim();

  if (nodeEnv === 'production' && (!origin || origin === '*')) {
    throw new Error(
      'Fatal: CORS_ORIGIN must be an explicit origin in production (wildcard * is not allowed).',
    );
  }

  return origin;
}

/** false | hop count (e.g. 1). Production must not use boolean true. */
function resolveTrustProxy(nodeEnv: string): false | number | true {
  const raw = (process.env.TRUST_PROXY ?? 'false').trim().toLowerCase();

  if (raw === '' || raw === 'false' || raw === '0') {
    return false;
  }

  if (raw === 'true') {
    if (nodeEnv === 'production') {
      throw new Error(
        'Fatal: TRUST_PROXY=true is not allowed in production. Use a hop count such as TRUST_PROXY=1 behind Nginx.',
      );
    }
    return true;
  }

  if (/^\d+$/.test(raw)) {
    const hops = Number.parseInt(raw, 10);
    if (hops < 1) {
      throw new Error('Fatal: TRUST_PROXY hop count must be >= 1 (or false).');
    }
    return hops;
  }

  throw new Error(
    `Fatal: Invalid TRUST_PROXY="${process.env.TRUST_PROXY}". Use false or a hop count (e.g. 1).`,
  );
}

function resolveBodyLimit(envKey: string, fallback: string) {
  const value = (process.env[envKey] || fallback).trim();
  if (!value) {
    return fallback;
  }
  return value;
}

export default () => {
  const nodeEnv = process.env.NODE_ENV || 'development';

  return {
    nodeEnv,
    port: parseInt(process.env.PORT || '3000', 10),
    databaseUrl: process.env.DATABASE_URL,
    jwtSecret: resolveJwtSecret(nodeEnv),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    corsOrigin: resolveCorsOrigin(nodeEnv),
    tz: process.env.TZ || 'Asia/Shanghai',
    trustProxy: resolveTrustProxy(nodeEnv),
    jsonBodyLimit: resolveBodyLimit('JSON_BODY_LIMIT', '1mb'),
    urlencodedBodyLimit: resolveBodyLimit('URLENCODED_BODY_LIMIT', '1mb'),
  };
};
