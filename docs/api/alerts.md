# Saved alerts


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


A student saves a search. When a matching **found** report is posted, the student gets one email. Emails contain only public details (title, category, location) and a link. Reports that are not listed (ID documents) never trigger alerts, and the finder is never notified about their own report.

## Routes

| Method | Path | Access |
| --- | --- | --- |
| POST | `/alerts` | Signed in |
| GET | `/alerts` | Signed in (own alerts) |
| DELETE | `/alerts/:id` | The owner |

## POST /alerts

| Field | Rule |
| --- | --- |
| `category` | optional, one of the item categories |
| `location` | optional, id of an active location |
| `keywords` | optional, up to 5 words of 2 to 30 characters (trimmed, lower-cased, duplicates removed) |

At least one of the three is required. **Every keyword** must appear in the title or description for an alert to match. A student can have at most **5** active alerts (`409`).

**Response 201**

```json
{
  "data": {
    "id": "6b2046c28d50a16f8853736b",
    "category": "WALLET_BAG",
    "location": null,
    "keywords": [
      "leather"
    ],
    "isActive": true,
    "createdAt": "2026-12-14T19:42:58.104Z"
  }
}
```

**Response 422**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "",
        "message": "Choose a category, a location or at least one keyword"
      }
    ]
  }
}
```

## GET /alerts

**Response 200**

```json
{
  "data": [
    {
      "id": "6b2046c28d50a16f8853736b",
      "category": "WALLET_BAG",
      "location": null,
      "keywords": [
        "leather"
      ],
      "isActive": true,
      "createdAt": "2026-12-14T19:42:58.104Z"
    }
  ]
}
```

## DELETE /alerts/:id

Response `204`. Someone else's alert returns `404`.

## Email provider

Emails use `EMAIL_PROVIDER=console` by default. For SMTP, set `EMAIL_PROVIDER=smtp` and configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`, and `EMAIL_FROM` in `backend/.env`. For development, create throwaway Ethereal credentials with `npm run email:ethereal`, then test with `npm run email:test`; Ethereal previews messages but never delivers real email.
