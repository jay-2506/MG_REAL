const path = require('path');
const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().optional().default(''),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  APP_URL: z.string().default('http://localhost:5173'),
  SINGLE_ADMIN_EMAIL: z.string().optional().default(''),
  JWT_ACCESS_SECRET: z.string().optional().default(''),
  JWT_REFRESH_SECRET: z.string().optional().default(''),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().positive().default(7),
  COOKIE_DOMAIN: z.string().optional().default(''),
  // "true" | "false". Empty = automatic: on when running on Render or in production
  // (HTTPS, frontend and API usually on different sites), off for local development.
  COOKIE_SECURE: z
    .string()
    .optional()
    .default('')
    .transform((v) => v.trim().toLowerCase()),
  // lax | strict | none. Empty = "none" when COOKIE_SECURE=true (frontend and API on
  // different sites, e.g. two *.onrender.com services), otherwise "lax".
  COOKIE_SAMESITE: z
    .string()
    .optional()
    .default('')
    .transform((v) => v.trim().toLowerCase())
    .pipe(z.enum(['', 'lax', 'strict', 'none'])),
  // Shared with the frontend server's /api proxy so the backend can trust the visitor IP it forwards
  PROXY_SHARED_SECRET: z.string().optional().default(''),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  EMAIL_FROM_NAME: z.string().default('MG REALTY'),
  EMAIL_FROM_ADDRESS: z.string().optional().default(''),
  ADVISORY_NOTIFICATION_EMAIL: z.string().optional().default(''),
  ENABLE_SWAGGER: z
    .string()
    .optional()
    .transform((v) => v !== 'false'),
  LOG_LEVEL: z.string().default('dev'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;

// Resolve COOKIE_SECURE: "true" | "false" | empty (automatic: on in production).
const explicitSecure = env.COOKIE_SECURE;
env.COOKIE_SECURE =
  explicitSecure === 'true' || (explicitSecure !== 'false' && env.NODE_ENV === 'production');

// COOKIE_DOMAIN must be a bare host ("example.com"), never a URL; Express throws a 500 on
// every login/register if it is invalid. onrender.com is a public suffix and browsers
// reject cookies scoped to it, so ignore it.
if (env.COOKIE_DOMAIN) {
  const cleaned = env.COOKIE_DOMAIN.trim()
    .replace(/^https?:\/\//i, '')
    .replace(/[/:].*$/, '')
    .toLowerCase();
  if (!cleaned || /(^|\.)onrender\.com$/.test(cleaned) || cleaned === 'localhost') {
    if (env.NODE_ENV !== 'test') {
      console.warn(`Ignoring COOKIE_DOMAIN="${env.COOKIE_DOMAIN}" (must be a custom domain or empty).`);
    }
    env.COOKIE_DOMAIN = '';
  } else {
    env.COOKIE_DOMAIN = cleaned;
  }
}

if (!env.COOKIE_SAMESITE) {
  env.COOKIE_SAMESITE = env.COOKIE_SECURE ? 'none' : 'lax';
}

// On Render (which always sets RENDER=true and serves HTTPS) the frontend and API live on
// different *.onrender.com sites. Browsers only send cookies across sites when they are
// Secure + SameSite=None; otherwise login "works" but every refresh fails with
// "Refresh token missing". Force that unless a custom COOKIE_DOMAIN makes them one site.
if (process.env.RENDER && !env.COOKIE_DOMAIN) {
  if (!env.COOKIE_SECURE || env.COOKIE_SAMESITE !== 'none') {
    console.warn(
      `Render cross-site deployment: overriding COOKIE_SECURE=${env.COOKIE_SECURE}, ` +
        `COOKIE_SAMESITE=${env.COOKIE_SAMESITE} with Secure + SameSite=None.`
    );
  }
  env.COOKIE_SECURE = true;
  env.COOKIE_SAMESITE = 'none';
}
// Browsers reject SameSite=None cookies that are not Secure.
if (env.COOKIE_SAMESITE === 'none' && !env.COOKIE_SECURE) {
  console.warn('COOKIE_SAMESITE=none requires COOKIE_SECURE=true; falling back to "lax".');
  env.COOKIE_SAMESITE = 'lax';
}

function assertProductionSecrets() {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be set in server/.env before starting the server.');
  }
  if (!env.JWT_ACCESS_SECRET || !env.JWT_REFRESH_SECRET) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be set in server/.env.');
  }
  if (env.NODE_ENV === 'production') {
    const required = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'CLIENT_ORIGIN', 'SINGLE_ADMIN_EMAIL'];
    for (const key of required) {
      if (!env[key] || String(env[key]).length < 8) {
        throw new Error(`Missing or weak production secret: ${key}`);
      }
    }
  }
}

module.exports = { env, assertProductionSecrets };
