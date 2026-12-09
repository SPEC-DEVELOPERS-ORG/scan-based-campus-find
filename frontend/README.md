# Scan Based Campus Find — Frontend

The **user-facing application** for Scan Based Campus Find, responsible for user interactions and role-based access control (RBAC).

Connects to the shared [backend](../backend) — it must **not** use a separate backend.

## Stack

React 19 · Vite · TypeScript · Tailwind CSS · React Router

## Structure

```
src/
├── lib/api.ts             # fetch wrapper for the shared backend + shared types
├── auth/                  # AuthProvider (session), useAuth(), <RequireRole> guard
├── components/            # Layout, LocationCard
├── pages/                 # Home (search), Location / Scan result, Login/Register, Profile
└── App.tsx                # Routes
```

## Routes

| Path | Page | Access |
| --- | --- | --- |
| `/` | Search campus locations | Public |
| `/locations/:id` | Location details | Public |
| `/scan/:code` | Opened by scanning a QR code | Public |
| `/login`, `/register` | Auth | Public |
| `/profile` | Current user | Signed in |

Protect a page by wrapping it: `<RequireRole roles={['STAFF', 'ADMIN']}>…</RequireRole>`. Leaving out `roles` means "any signed-in user". The backend enforces the same rules.

## Setup

```bash
cp .env.example .env    # VITE_API_URL → the backend, default http://localhost:4000/api
npm run dev             # http://localhost:5173
```
