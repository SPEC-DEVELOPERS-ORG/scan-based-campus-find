The **single, centralized backend** for Scan Based Campus Find. Both the [dashboard](../dashboard) and [frontend](../frontend) connect to this same backend — do not create separate backends for them.

> If your README had more text at the top before, keep that text above this line and add the sections below.

## 1. Requirements

- **Node.js 20 or newer** (`node -v`)
- **MongoDB**: either installed on your computer, or a free cluster on MongoDB Atlas
- **Git**

## 2. Setup (step by step)

```powershell
cd backend
npm install
Copy-Item .env.example .env      # Windows PowerShell. On Mac/Linux: cp .env.example .env
```

Open `backend/.env` in VS Code and fill in the values (see the table below). **Never commit `.env`.**

```powershell
npm run dev
```

You should see `MongoDB connected` and `Server running on port 5000`. Open http://localhost:5000/api/v1/health: it shows `{"data":{"status":"ok"}}`.

### Email provider

Email uses the console provider by default. For local SMTP testing, run `npm run email:ethereal` and copy its throwaway settings into `backend/.env`, then run `npm run email:test`. Ethereal shows a preview link in the backend terminal and never delivers real email. For an actual SMTP service, set its host, port, credentials and sender in `.env` and use `EMAIL_PROVIDER=smtp`.

### Swagger API docs

While running locally in development, open http://localhost:5000/api-docs to browse and try the API. Sign in using `POST /auth/login` in Swagger first; the backend sets an HttpOnly cookie used by protected endpoints. The interactive docs are disabled when `NODE_ENV=production`.

### Environment variables

| Variable | Meaning | Example |
| --- | --- | --- |
| `PORT` | Port of the API | `5000` |
| `NODE_ENV` | `development` or `production` | `development` |
| `MONGO_URI` | MongoDB connection link | `mongodb://localhost:27017/campusfind` |
| `JWT_SECRET` | Long random text that signs login tokens (32+ characters in production) | `Zk3...` |
| `CORS_ORIGINS` | Websites allowed to call the API, comma-separated (frontend and dashboard) | `http://localhost:5173,http://localhost:5174` |
| `ALLOWED_EMAIL_DOMAINS` | University email domains that may register, comma-separated | `example.edu` |
| `CLIENT_URL` | *(optional)* Address of the student website, used in email links. Default: the first `CORS_ORIGINS` item | `http://localhost:5173` |
| `UPLOAD_DIR` | *(optional)* Folder for uploaded images. Default: `uploads` | `uploads` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | *(optional)* Leave all three empty for local storage, or populate all three to enable Cloudinary. Partial configuration is invalid. Keep the API secret only in the backend environment. | Cloudinary dashboard values |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Only for `npm run seed:admin` (first administrator) | `admin@example.edu` |

## 3. First administrator and sample data

An admin cannot register through the API. Create the first one on your computer:

```powershell
# put ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first
npm run seed:admin
npm run seed:locations      # optional: adds 10 sample campus locations (safe to run again)
```

The scripts never print the password. `seed:admin` refuses to run if the email already exists.

## 4. Tests

```powershell
npm test
```

The tests use a temporary MongoDB that is downloaded the **first time** (about 100 MB, needs internet). If the download fails or you prefer your own MongoDB, run:

```powershell
$env:TEST_MONGO_URI = "mongodb://localhost:27017"
npm test
```

Every test file uses its own temporary database and removes it afterwards, so your real data is not touched.

## 5. Folder layout

```
backend/
  scripts/            seed-admin.js, seed-locations.js
  src/
    app.js            builds the Express app (security, CORS, routes, errors)
    server.js         connects to MongoDB and starts listening
    config/           env.js (settings), db.js (MongoDB connection)
    models/           Mongoose schemas and response serializers
    domain/           persistence-independent business rules (claim policy/status transitions)
    application/      repository port definitions for feature use cases
    infrastructure/
      adapters/mongo/ MongoDB implementations of application ports
      composition/    selects adapters and connects application dependencies
    routes/           which URL goes to which controller (all under /api/v1)
    controllers/      read the request, call a service, send the response
    services/         application use cases and external provider services
    middleware/       auth.js (login/roles), validate.js, upload.js, errorHandler.js, rateLimiters.js
    validators/       zod rules for request data
    utils/            ApiError, asyncHandler, objectId, pagination, imageType, idDocument
    tests/            Jest + Supertest tests
```

Feature persistence flows through a port: **route → middleware → controller → use case → repository port → adapter → database**. The MongoDB adapter is selected in `infrastructure/composition/`.

## 6. API

All routes are under `/api/v1`. Full documentation with real examples is in [`docs/api/`](../docs/api/README.md):

| File | Content |
| --- | --- |
| [`auth-admin.md`](../docs/api/auth-admin.md) | register, login, logout, current user, suspend users |
| [`locations.md`](../docs/api/locations.md) | campus locations |
| [`items.md`](../docs/api/items.md) | reports, search, images, verification questions, unlisted items |
| [`claims.md`](../docs/api/claims.md) | claims and administrator review |
| [`alerts.md`](../docs/api/alerts.md) | saved alerts |

## 7. Common errors

| Message | Cause and fix |
| --- | --- |
| `Missing environment variable(s): ...` | `backend/.env` is missing or incomplete. Copy `.env.example` to `.env` and fill it in |
| `Could not connect to MongoDB` | MongoDB is not running, or `MONGO_URI` is wrong. For Atlas: check the password and allow your IP address in Atlas "Network Access" |
| `Port 5000 is already in use` | Another program uses the port. Close it, or change `PORT` in `.env` |
| Browser shows a CORS error | The website address is not in `CORS_ORIGINS`. Add it (with `http://` and the port) and restart |
| `Cannot find module ...` | Run `npm install` inside `backend` |
| `401 UNAUTHENTICATED` in the browser | The request is missing `credentials: "include"`, or you are not signed in |
| `Origin not allowed by CORS` (403) | Same as the CORS error: check `CORS_ORIGINS` |
| `npm test` stuck at the start | The test MongoDB is downloading (first run only), or set `TEST_MONGO_URI` as shown above |
| `429 Too Many Requests` | Signed-in users have a 600-request limit per 15 minutes; visitors share 1,200 requests per IP. Login and registration allow 1,000 requests per IP and 10 attempts per email per 15 minutes. Limits use in-memory storage per backend process; use a shared store such as Redis when running multiple backend instances. |
## Authentication and account review

The request and response details for email verification, password setup, risk review, and admin user management are in [auth-admin.md](docs/api/auth-admin.md). Configure email and optional AI review with the variables in `.env.example`.

## Production security setup

See [Security operations](docs/SECURITY_OPERATIONS.md) for HTTPS, WAF/DDoS, MongoDB network restrictions, monitoring, backups, and recovery setup. Production requires a canonical `PUBLIC_API_URL`. New passwords require 15 characters.
