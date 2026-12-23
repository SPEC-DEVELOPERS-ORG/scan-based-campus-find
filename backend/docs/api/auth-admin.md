# Authentication and admin user API

All endpoints use `/api/v1`. JSON errors follow `{ "error": { "code", "message", "details": [] } }`; successful responses use `{ "data": ... }`. Admin routes require a signed-in user with the ADMIN role. Administrators who enroll MFA must provide a second factor at login.

## Account states

`PENDING_VERIFICATION`, `PENDING_REVIEW`, `ACTIVE`, `SUSPENDED`, and `DELETED` are the new lifecycle states. Legacy `PENDING` remains accepted for existing records. Only ACTIVE accounts can use authenticated APIs. DELETED accounts are anonymized and their old sessions are denied.

## `POST /auth/register`

Creates a student. Existing university-domain validation and the registration password rules (15–72 characters and at most 72 UTF-8 bytes) remain in force. With `EMAIL_VERIFICATION_REQUIRED=true` (default), the user starts as `PENDING_VERIFICATION`, and the API sends a 24-hour email link. No token is returned. Email delivery failure is logged safely; the endpoint still returns 201 so the user can request a resend.

Example request:

```json
{"universityEmail":"student@example.edu","password":"a-long-campus-passphrase","displayName":"Student One"}
```

Example response (`201`):

```json
{"data":{"id":"65f000000000000000000001","universityEmail":"student@example.edu","displayName":"Student One","role":"STUDENT","accountStatus":"PENDING_VERIFICATION","emailVerified":false,"verifiedAt":null,"mfaEnabled":false,"createdAt":"2026-12-19T12:00:00.000Z"},"message":"Registration successful"}
```

`EMAIL_VERIFICATION_REQUIRED=false` creates an ACTIVE, email-verified account directly. Errors include `422 VALIDATION_ERROR` and `409 CONFLICT` for a duplicate email.

## `POST /auth/login`

Body: `{ "universityEmail": "...", "password": "..." }`. Success sets the HttpOnly session cookie. `PENDING_VERIFICATION` returns `403 FORBIDDEN` with `Verify your email first. Check your university inbox.`; `PENDING_REVIEW` returns `403 FORBIDDEN` with `Your account is waiting for review.`; suspended accounts retain their existing 403 response. Unknown emails, wrong passwords, and deleted accounts share the same generic 401 response. Administrators do not need an MFA code to sign in.

Example successful response (`200`):

```json
{"data":{"id":"65f000000000000000000001","universityEmail":"student@example.edu","displayName":"Student One","role":"STUDENT","accountStatus":"ACTIVE","emailVerified":true,"verifiedAt":"2026-12-19T12:00:00.000Z","mfaEnabled":false,"createdAt":"2026-12-19T11:00:00.000Z"}}
```

## `POST /auth/verify-email`

Body: `{ "token": "<43-character token from the email link>" }`. This POST consumes only an unexpired `VERIFY_EMAIL` token, once. It never auto-approves on AI failure, invalid output, missing configuration, a REVIEW recommendation, or a score at/above `AI_APPROVE_BELOW`.

Example (`200`): `{"data":{"status":"ACTIVE"}}` or `{"data":{"status":"PENDING_REVIEW"}}`.

Invalid, expired, reused, or wrong-purpose token: `400 BAD_REQUEST` with a generic invalid-link message. The system audit records `USER_AUTO_VERIFIED` or `USER_SENT_TO_REVIEW`, the score and reasons, but never the prompt or token.

## `POST /auth/resend-verification`

Body: `{ "universityEmail": "student@example.edu" }`. Always returns the same `200` response whether the address is unknown, already verified, or not awaiting verification. Only pending accounts receive a replaced 24-hour link. Limited to three requests per hour by IP and by email.

Example (`200`): `{"data":{"message":"If this account needs verification, a new email was sent"}}`.

Malformed address: `422 VALIDATION_ERROR`. Rate limit: `429 TOO_MANY_REQUESTS`.

## `POST /auth/set-password`

Body: `{ "token": "<43-character invite token>", "password": "new-password" }`. Password is 8–72 characters and at most 72 UTF-8 bytes. A single-use, unexpired `SET_PASSWORD` token is required. The endpoint returns the safe user shape and never returns the token.

Example (`200`): `{"data":{"id":"65f000000000000000000002","universityEmail":"new@example.edu","displayName":"New Student","role":"STUDENT","accountStatus":"ACTIVE","emailVerified":true,"verifiedAt":"2026-12-19T12:00:00.000Z","mfaEnabled":false,"createdAt":"2026-12-19T12:00:00.000Z"}}`.

Invalid, expired, reused, or wrong-purpose token: `400 BAD_REQUEST`; invalid input: `422 VALIDATION_ERROR`.

## `GET /admin/users`

ADMIN session required. Optional query: `q` (literal substring of email or display name), `status`, `role`, `page` (default 1), and `limit` (default 20, max 50). Results are newest first and use the safe user shape plus `emailVerified` and `verifiedAt`; response metadata is `{page,limit,total}`. Filter the manual review queue with `?status=PENDING_REVIEW`.

Example (`200`): `{"data":[{"id":"65f000000000000000000001","universityEmail":"student@example.edu","displayName":"Student One","role":"STUDENT","accountStatus":"PENDING_REVIEW","emailVerified":true,"verifiedAt":"2026-12-19T12:00:00.000Z","mfaEnabled":false,"createdAt":"2026-12-19T11:00:00.000Z"}],"meta":{"page":1,"limit":20,"total":1}}`.

Invalid filters or pagination return `422 VALIDATION_ERROR`; non-admin callers receive 403 and unauthenticated callers 401.

## `POST /admin/users`

ADMIN session required. Body: `{ "universityEmail": "...", "displayName": "..." }`. The university domain must be allowed. Creates a STUDENT with an unusable random password, marks the email verified, and sends a 24-hour `SET_PASSWORD` link. The request cannot set a role or password. Duplicate email: `409 CONFLICT`; invalid input: `422 VALIDATION_ERROR`.

Example (`201`): `{"data":{"id":"65f000000000000000000002","universityEmail":"new@example.edu","displayName":"New Student","role":"STUDENT","accountStatus":"ACTIVE","emailVerified":true,"verifiedAt":"2026-12-19T12:00:00.000Z","mfaEnabled":false,"createdAt":"2026-12-19T12:00:00.000Z"}}`.

## `PATCH /admin/users/:id/status`

ADMIN session required. Existing body `{ "accountStatus": "ACTIVE" | "SUSPENDED" }` remains. This also approves a `PENDING_REVIEW` account when set to ACTIVE and emails an approval notice. Admins cannot change their own status (`409 CONFLICT`). Invalid id/body returns 422; unknown or deleted user returns 404.

Example (`200`): `{"data":{"id":"65f000000000000000000001","universityEmail":"student@example.edu","displayName":"Student One","role":"STUDENT","accountStatus":"ACTIVE","emailVerified":true,"verifiedAt":"2026-12-19T12:00:00.000Z","mfaEnabled":false,"createdAt":"2026-12-19T11:00:00.000Z"}}`.

## `DELETE /admin/users/:id`

ADMIN session required. Body: `{ "reason": "required explanation" }`, reason 3–300 characters. Soft-deletes and anonymizes the account, frees its email for re-registration, closes its OPEN reports, withdraws its submitted/under-review claims through the claim transition, and preserves claims/items/audit history. Refuses self-deletion, deleting the last ACTIVE admin, or deletion while an approved claim is unresolved (`409 CONFLICT`). Invalid id/body returns 422; unknown/already-deleted user returns 404.

Example (`200`): `{"data":{"id":"65f000000000000000000001","accountStatus":"DELETED"}}`.

## `POST /admin/users/:id/reset-mfa`

ADMIN session required. Clears MFA enrollment for a non-deleted student account after the administrator verifies the student's identity out of band. The student can then sign in and enroll a new authenticator. This action is recorded in the admin audit log.

## Environment

See `backend/.env.example`. `EMAIL_VERIFICATION_REQUIRED` defaults true; the test setup forces false for legacy suites. `FRONTEND_URL` builds verification, password setup, and login links. `EMAIL_PROVIDER` is `console` (default), `smtp`, or `resend`; SMTP uses `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`/`SMTP_PASS`, and `EMAIL_FROM`; Resend uses `RESEND_API_KEY` and `EMAIL_FROM`. Anthropic review uses `AI_API_KEY`, `AI_MODEL`, `AI_TIMEOUT_MS` (5000 default), `AI_DAILY_LIMIT` (500 default), and `AI_APPROVE_BELOW` (30 default). The daily API-call budget is stored in MongoDB and shared by backend instances. Without an AI key, verified users enter manual review.
