# Scan Based Campus Find

A scan-based system to help students and staff locate places, resources, and services across campus.

## Overview

Users scan QR codes placed around campus to instantly access:

- **Location info** — where you are and what's nearby.
- **Navigation** — directions to buildings, offices, labs, and facilities.
- **Lost & found** — report or recover items via scannable tags.
- **Quick links** — schedules, contacts, and service details for a location.

## Status

🚧 Early development — concept and core features are being defined.

## Getting Started

Setup and usage instructions will be added as the project evolves.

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
