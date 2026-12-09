# Scan Based Campus Find

A scan-based system to help students and staff locate places, resources, and services across campus.

## Overview

Users scan QR codes placed around campus to instantly access:

- **Location info** — where you are and what's nearby.
- **Navigation** — directions to buildings, offices, labs, and facilities.
- **Lost & found** — report or recover items via scannable tags.
- **Quick links** — schedules, contacts, and service details for a location.

## Status

🚧 Early development. The stack is scaffolded and runs end to end; features are being built on top.

## Tech stack

| Part | Stack |
| --- | --- |
| `backend/` | Node.js, Express 5, TypeScript, Prisma ORM, PostgreSQL, JWT auth, Zod validation, Vitest |
| `dashboard/` | React 19, Vite, TypeScript, Tailwind CSS, React Router |
| `frontend/` | React 19, Vite, TypeScript, Tailwind CSS, React Router |

The repo is an npm workspace: one `npm install` at the root installs all three apps.

## Getting started

Requirements: Node.js 22+ and PostgreSQL 14+.

```bash
# 1. Install everything
npm install

# 2. Configure each app (then edit the values)
cp backend/.env.example backend/.env
cp dashboard/.env.example dashboard/.env
cp frontend/.env.example frontend/.env

# 3. Create the database tables and the first admin account
npm run db:migrate -w backend
npm run db:seed -w backend

# 4. Run each app in its own terminal
npm run dev:backend     # API        → http://localhost:4000/api
npm run dev:frontend    # User app   → http://localhost:5173
npm run dev:dashboard   # Admin app  → http://localhost:5174
```

Log in to the dashboard with the `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `backend/.env`, add a location, and generate a QR code. Scanning it with a phone opens `frontend/scan/<code>`.

## How scanning works

1. An admin creates a **location** in the dashboard and generates one or more **QR codes** for it.
2. Each QR code encodes a URL: `<FRONTEND_URL>/scan/<code>`.
3. A student scans it with their phone camera, and the frontend opens that URL.
4. The frontend calls `GET /api/scan/<code>`, which returns the location and counts the scan.

## Roles

| Role | Can do |
| --- | --- |
| `STUDENT` | Default for sign-ups. Browse and scan locations. |
| `STAFF` | Reserved for staff-only features. |
| `ADMIN` | Everything above, plus the dashboard: manage locations, QR codes and user roles. |

Roles are enforced by the backend (`requireAuth` / `requireRole` middleware). The frontend and dashboard guards only hide UI.

## Development workflow

- Branch from `staging`, e.g. `feature/lost-and-found` or `fix/scan-404`.
- Open PRs against `staging`, never `main`. Include a description and screenshots.
- `main` and `staging` are protected: every PR needs 1 approval and resolved conversations.
- CI runs lint, type-check, tests and build for all three apps on every PR.

Useful root scripts: `npm run lint`, `npm run build`, `npm test`.

## Maintained by

[SPEC Developers](https://github.com/SPEC-DEVELOPERS-ORG)

## Project Structure

This project is organized as a monorepo with three applications sharing **one** centralized backend:

```
scan-based-campus-find/
├── backend/     # Database, auth, shared services, APIs, core business logic (single source of truth)
├── dashboard/   # Admin dashboard — own env config, administrative operations
└── frontend/    # User-facing app — user interactions and role-based access control (RBAC)
```

> **Important:** The dashboard and frontend both connect to the **same** backend. Do not create separate backends for them.

Mentors initialize each of the three applications and keep the implementation clean.
