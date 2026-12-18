const { env } = require('./env');

// Normalise origins so "https://site.com/" and "HTTPS://Site.com" match "https://site.com"
function normalizeOrigin(origin) {
  return String(origin || '')
    .trim()
    .replace(/\/+$/, '')
    .toLowerCase();
}

// Origins that are always allowed, in addition to CLIENT_ORIGIN from the environment
const DEFAULT_ORIGINS = [
  'https://mg-real-fe.onrender.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

const allowedOrigins = [
  ...new Set(
    [...env.CLIENT_ORIGIN.split(','), ...DEFAULT_ORIGINS].map(normalizeOrigin).filter(Boolean)
  ),
];

function isOriginAllowed(origin) {
  // Requests without an Origin header (server-to-server, Postman, health checks) are allowed
  if (!origin) return true;
  return allowedOrigins.includes(normalizeOrigin(origin));
}

const corsOptions = {
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    console.warn(`CORS blocked origin: ${origin}`);
    // Don't throw: just omit CORS headers so the browser blocks it cleanly
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Requested-With'],
  exposedHeaders: ['X-Request-Id', 'X-CSRF-Token'],
  optionsSuccessStatus: 204,
  maxAge: 600,
};

module.exports = { corsOptions, allowedOrigins, isOriginAllowed, normalizeOrigin };
