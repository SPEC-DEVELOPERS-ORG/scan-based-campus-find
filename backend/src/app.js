// app.js - builds the Express app. It does NOT start the server (server.js does),
// so the tests can import the app and call it without opening a port.
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';

import config from './config/env.js';
import apiRouter from './routes/index.js';
import openApiDocument from './docs/openapi.js';
import { readToken } from './services/authService.js';
import { requestId, logSecurityEvent } from './services/securityLogService.js';
import { csrfOriginGuard } from './middleware/csrfOriginGuard.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { forbidden, tooManyRequests } from './utils/ApiError.js';

const app = express();

app.use((req, res, next) => {
  req.requestId = requestId();
  res.setHeader('X-Request-Id', req.requestId);
  next();
});

// Keep interactive API documentation available for local development only.
// Swagger UI needs inline bootstrap styles/scripts, so this relaxed CSP applies only here.
if (config.nodeEnv === 'development') {
  app.use(
    '/api-docs',
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
        },
      },
    })
  );
  app.get('/api-docs/openapi.json', (req, res) => res.json(openApiDocument));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));
}

// If the app runs behind one proxy (most hosting platforms), trust it so the
// rate limiter sees the real client IP. Review this when the hosting is chosen.
if (config.isProduction) {
  app.set('trust proxy', 1);
}

// Enforce TLS at the edge in production; trust proxy is limited to one configured proxy above.
app.use((req, res, next) => {
  if (!config.isProduction || req.secure) return next();
  return res.redirect(308, `${config.publicApiUrl}${req.originalUrl}`);
});

// 1. Security headers.
//    crossOriginResourcePolicy "cross-origin": the frontend and the dashboard run on other
//    addresses and must be allowed to show images from this API (<img src=".../api/v1/images/...">).
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// 2. CORS: only the apps listed in CORS_ORIGINS (frontend and dashboard) may call the API.
//    "credentials: true" lets the browser send the login cookie.
app.use(
  cors({
    origin(origin, callback) {
      // No Origin header = Postman, curl or server-to-server calls: allow.
      const localApiOrigins = config.nodeEnv === 'development'
        ? [`http://localhost:${config.port}`, `http://127.0.0.1:${config.port}`]
        : [];
      if (!origin || config.corsOrigins.includes(origin) || localApiOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(forbidden('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);

// Parse cookies and identify a signed-in user before rate limiting. This keeps
// authenticated students on shared campus Wi-Fi from sharing one request quota.
app.use(cookieParser());
app.use(csrfOriginGuard);
app.use((req, res, next) => {
  req.rateLimitUserId = readToken(req.cookies?.token);
  next();
});

// 3. General rate limit: authenticated users get separate quotas; visitors share
// a larger IP-based quota. Limits are per process unless a shared store is added.
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: (req) => (req.rateLimitUserId ? 600 : 1200),
    keyGenerator: (req) =>
      req.rateLimitUserId ? `user:${req.rateLimitUserId}` : `ip:${ipKeyGenerator(req.ip)}`,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.isTest,
    handler: (req, res, next) => {
      logSecurityEvent('http.rate_limited', req, { route: req.path, method: req.method });
      next(tooManyRequests());
    },
  })
);

// 4. Read JSON bodies (max 1 MB)
app.use(express.json({ limit: '1mb' }));

// 5. Remove MongoDB operators such as $ne or $gt from user input (NoSQL injection)
app.use(mongoSanitize());

// 6. All API routes live under /api/v1
app.use('/api/v1', apiRouter);

// 7. Unknown routes, then errors (these two must stay last)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
