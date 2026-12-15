# CampusFind API

Base URL (development): `http://localhost:5000/api/v1`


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


## Documents

| File | Routes |
| --- | --- |
| [auth-admin.md](auth-admin.md) | register, login, logout, current user, suspend or re-activate users |
| [locations.md](locations.md) | campus locations |
| [items.md](items.md) | lost and found reports, search, images, verification questions, unlisted items |
| [claims.md](claims.md) | claims and administrator review |
| [alerts.md](alerts.md) | saved alerts |

These documents were written from real responses of the running API.
