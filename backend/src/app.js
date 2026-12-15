// app.js - builds the Express app. It does NOT start the server (server.js does),
// so the tests can import the app and call it without opening a port.
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import { rateLimit } from 'express-rate-limit';

import config from './config/env.js';
import apiRouter from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { forbidden, tooManyRequests } from './utils/ApiError.js';

const app = express();

// If the app runs behind one proxy (most hosting platforms), trust it so the
// rate limiter sees the real client IP. Review this when the hosting is chosen.
if (config.isProduction) {
  app.set('trust proxy', 1);
}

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
      if (!origin || config.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(forbidden('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);

// 3. Global rate limit: 100 requests per 15 minutes per IP (off during tests)
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.isTest,
    handler: (req, res, next) => next(tooManyRequests()),
  })
);

// 4. Read JSON bodies (max 1 MB) and cookies
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// 5. Remove MongoDB operators such as $ne or $gt from user input (NoSQL injection)
app.use(mongoSanitize());

// 6. All API routes live under /api/v1
app.use('/api/v1', apiRouter);

// 7. Unknown routes, then errors (these two must stay last)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
