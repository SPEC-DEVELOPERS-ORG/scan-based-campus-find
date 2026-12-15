# Auth and admin users


All routes start with `/api/v1`. Success responses look like `{ "data": ... }` (lists add `"meta": { "page", "limit", "total" }`).
Errors always look like this:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": [ { "field": "title", "message": "..." } ] } }
```

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `BAD_REQUEST` | Broken JSON or body too large |
| 401 | `UNAUTHENTICATED` | Not signed in |
| 403 | `FORBIDDEN` | Signed in, but not allowed |
| 404 | `NOT_FOUND` | Does not exist (or you may not see it) |
| 409 | `CONFLICT` | Clashes with the current state (duplicate, wrong status) |
| 422 | `VALIDATION_ERROR` | Invalid input, see `details` |
| 429 | `TOO_MANY_REQUESTS` | Rate limit |
| 500 | `INTERNAL_ERROR` | Server bug |

Frontend notes: send `credentials: "include"` on every request (the login cookie is HttpOnly). Ids are 24-character strings. Dates are ISO 8601 strings.


## Login cookie

`POST /auth/login` sets an **HttpOnly cookie named `token`** (a signed JWT, valid 2 hours). The browser sends it automatically when the request uses `credentials: "include"`. JavaScript cannot read it. The server loads the user from the database on **every** request, so a suspended account is blocked at once.

Roles: `STUDENT`, `ADMIN`. Account status: `PENDING`, `ACTIVE`, `SUSPENDED` (only `ACTIVE` accounts can use the API).

## Routes

| Method | Path | Access |
| --- | --- | --- |
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| POST | `/auth/logout` | Signed in |
| GET | `/users/me` | Signed in |
| PATCH | `/admin/users/:id/status` | Admin |

`register` and `login` are limited to 10 requests per 15 minutes per IP.

## POST /auth/register

Body (other fields, like `role`, are ignored):

| Field | Rule |
| --- | --- |
| `universityEmail` | required, valid email, domain must be in `ALLOWED_EMAIL_DOMAINS`; trimmed and lower-cased |
| `password` | required, 8 to 72 characters |
| `displayName` | optional, max 50 characters |

New accounts are always `STUDENT` and `ACTIVE`.

```json
{ "universityEmail": "finder@example.edu", "password": "Password123", "displayName": "Finder" }
```

**Response 201**

```json
{
  "data": {
    "id": "6b2046c18d50a16f88537357",
    "universityEmail": "finder@example.edu",
    "displayName": "Finder",
    "role": "STUDENT",
    "accountStatus": "ACTIVE",
    "createdAt": "2026-12-14T19:42:57.813Z"
  },
  "message": "Registration successful"
}
```

**Response 422 (wrong domain, short password)**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "universityEmail",
        "message": "Use your university email (example.edu)"
      },
      {
        "field": "password",
        "message": "Password must be at least 8 characters"
      }
    ]
  }
}
```

A duplicate email returns `409 CONFLICT`.

## POST /auth/login

Body: `{ "universityEmail": "...", "password": "..." }`

**Response 200**

```json
{
  "data": {
    "id": "6b2046c18d50a16f88537357",
    "universityEmail": "finder@example.edu",
    "displayName": "Finder",
    "role": "STUDENT",
    "accountStatus": "ACTIVE",
    "createdAt": "2026-12-14T19:42:57.813Z"
  }
}
```

**Response 401 (the same message for a wrong password and an unknown email)**

```json
{
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "Invalid email or password",
    "details": []
  }
}
```

A `SUSPENDED` account gets `403 FORBIDDEN`.

## POST /auth/logout

Needs a login. Clears the cookie. Response `204` (no body).

## GET /users/me

**Response 200**

```json
{
  "data": {
    "id": "6b2046c18d50a16f88537357",
    "universityEmail": "finder@example.edu",
    "displayName": "Finder",
    "role": "STUDENT",
    "accountStatus": "ACTIVE",
    "createdAt": "2026-12-14T19:42:57.813Z"
  }
}
```

**Response 401**

```json
{
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "You are not signed in",
    "details": []
  }
}
```

## PATCH /admin/users/:id/status

Admin only. Body: `{ "accountStatus": "ACTIVE" | "SUSPENDED" }`. An admin cannot change their own status (`409`). Each change is written to the audit log (`USER_STATUS_CHANGED`).

**Response 200**

```json
{
  "data": {
    "id": "6b2046c18d50a16f88537358",
    "universityEmail": "owner@example.edu",
    "displayName": "Owner",
    "role": "STUDENT",
    "accountStatus": "SUSPENDED",
    "createdAt": "2026-12-14T19:42:57.830Z"
  }
}
```

A student calling this route gets `403`. An unknown user gets `404`, an invalid id `422`.

## Creating the first admin

An admin cannot register through the API. On the server, put `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` and run `npm run seed:admin` once.
