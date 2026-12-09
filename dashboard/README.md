# Scan Based Campus Find — Dashboard

The **admin dashboard** for Scan Based Campus Find, dedicated to administrative operations and management.

It has its **own environment configuration** and connects to the shared [backend](../backend) — it must **not** use a separate backend.

## Stack

React 19 · Vite · TypeScript · Tailwind CSS · React Router · qrcode.react

## What's here

- **Admin-only login.** Accounts without the `ADMIN` role are turned away.
- **Locations:** list, create, delete.
- **QR codes:** generate codes for a location and preview the printable QR, with a scan count for each.
- **Users:** list everyone and change their role.

## Structure

```
src/
├── lib/api.ts             # fetch wrapper for the shared backend + shared types
├── auth/                  # AuthProvider (admin session), <RequireAdmin> guard
├── components/Layout.tsx  # Sidebar shell
├── pages/                 # Login, Locations, LocationDetail (QR codes), Users
└── App.tsx                # Routes
```

## Setup

```bash
cp .env.example .env    # VITE_API_URL → backend, VITE_FRONTEND_URL → used inside QR codes
npm run dev             # http://localhost:5174
```

Create the first admin with `npm run db:seed` in `backend/`.
