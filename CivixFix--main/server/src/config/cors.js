const normalizeOrigin = (url = '') => url.trim().replace(/\/+$/, '');

export const getAllowedOrigins = () => {
  const envOrigins = (process.env.CLIENT_URL || 'https://civix-fix.vercel.app')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  return Array.from(new Set(['https://civix-fix.vercel.app', ...envOrigins]));
};

export const corsOriginValidator = (origin, callback) => {
  if (!origin) {
    return callback(null, true);
  }

  const normalized = normalizeOrigin(origin);
  const allowedOrigins = getAllowedOrigins();

  if (allowedOrigins.includes(normalized)) {
    return callback(null, true);
  }

  // Allow Vercel preview deployments for this project
  if (/^https:\/\/civix-fix(-[a-z0-9-]+)?\.vercel\.app$/i.test(normalized)) {
    return callback(null, true);
  }

  // Allow local development origins only outside production
  if (
    process.env.NODE_ENV !== 'production' &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)
  ) {
    return callback(null, true);
  }

  return callback(new Error(`CORS policy blocked origin: ${origin}`));
};

export const corsOptions = {
  origin: corsOriginValidator,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  optionsSuccessStatus: 204
};

