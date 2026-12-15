# Claims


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


## Routes

| Method | Path | Access |
| --- | --- | --- |
| POST | `/items/:id/claims` | Signed in |
| GET | `/claims/:id` | The claimant or an admin |
| GET | `/users/me/claims` | Signed in |
| POST | `/claims/:id/withdraw` | The claimant |
| GET | `/admin/claims` | Admin |
| PATCH | `/admin/claims/:id` | Admin |
| POST | `/admin/claims/:id/mark-returned` | Admin |

## Claim statuses

`SUBMITTED` → `UNDER_REVIEW` → `APPROVED` or `REJECTED`; `APPROVED` → `RETURNED` (or `EXPIRED`); `SUBMITTED` or `UNDER_REVIEW` → `WITHDRAWN`. Any other change returns `409`.

| Status | Meaning |
| --- | --- |
| `SUBMITTED` | Waiting for an administrator |
| `UNDER_REVIEW` | An administrator opened it |
| `APPROVED` | Approved: the owner collects the item |
| `REJECTED` | Rejected (see `reviewNote`) |
| `WITHDRAWN` | The claimant cancelled |
| `RETURNED` | The item was handed over |

What happens to the **item**: a new claim sets it to `CLAIM_PENDING`; an approval sets it to `APPROVED` and rejects all competing claims; a rejection or withdrawal sets it back to `OPEN` when no other claim is waiting; "mark returned" sets it to `RETURNED`.

## POST /items/:id/claims

The claimant answers **every** verification question of the item (get them from `GET /items/:id/verification-questions`).

```json
{ "answers": [ { "questionId": "<question id>", "answerText": "The card inside is blue" } ] }
```

| Rule | Error |
| --- | --- |
| each `answerText` is 1 to 500 characters | 422 |
| one answer per question, no duplicates, no unknown questions | 422 |
| you cannot claim your own item | 403 |
| you already have an active claim on this item | 409 |
| the item must be a listed FOUND item that is `OPEN` or `CLAIM_PENDING` | 404 / 409 |

**Response 201**

```json
{
  "data": {
    "id": "6b2046c28d50a16f88537370",
    "status": "SUBMITTED",
    "submittedAt": "2026-12-14T19:42:58.131Z",
    "decidedAt": null,
    "item": {
      "id": "6b2046c18d50a16f88537361",
      "title": "Black leather wallet",
      "category": "WALLET_BAG",
      "reportType": "FOUND",
      "status": "CLAIM_PENDING",
      "description": "Found near the library entrance, left side",
      "images": [
        {
          "id": "6b2046c28d50a16f88537366",
          "url": "/api/v1/images/a14fce39-603b-4799-99b5-38f5039fe4cd.png"
        }
      ]
    },
    "reviewNote": null,
    "answers": [
      {
        "questionId": "6b2046c18d50a16f88537363",
        "questionText": "What color is the card inside?",
        "answerText": "The card inside is blue"
      }
    ]
  }
}
```

**Response 409 (already claimed)**

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "You already have an active claim on this item",
    "details": []
  }
}
```

**Response 403 (own item)**

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You cannot claim your own item",
    "details": []
  }
}
```

## GET /claims/:id

The claimant sees the claim, their answers with the question texts, and the `reviewNote`. **Administrators** also get `claimant`, `reviewedBy` and the item's `privateDescription`. Other students and the finder get `403`.

**Response 200 (the claimant)**

```json
{
  "data": {
    "id": "6b2046c28d50a16f88537370",
    "status": "SUBMITTED",
    "submittedAt": "2026-12-14T19:42:58.131Z",
    "decidedAt": null,
    "item": {
      "id": "6b2046c18d50a16f88537361",
      "title": "Black leather wallet",
      "category": "WALLET_BAG",
      "reportType": "FOUND",
      "status": "CLAIM_PENDING",
      "description": "Found near the library entrance, left side",
      "images": [
        {
          "id": "6b2046c28d50a16f88537366",
          "url": "/api/v1/images/a14fce39-603b-4799-99b5-38f5039fe4cd.png"
        }
      ]
    },
    "reviewNote": null,
    "answers": [
      {
        "questionId": "6b2046c18d50a16f88537363",
        "questionText": "What color is the card inside?",
        "answerText": "The card inside is blue"
      }
    ]
  }
}
```

**Response 200 (an administrator)**

```json
{
  "data": {
    "id": "6b2046c28d50a16f88537370",
    "status": "SUBMITTED",
    "submittedAt": "2026-12-14T19:42:58.131Z",
    "decidedAt": null,
    "item": {
      "id": "6b2046c18d50a16f88537361",
      "title": "Black leather wallet",
      "category": "WALLET_BAG",
      "reportType": "FOUND",
      "status": "CLAIM_PENDING",
      "description": "Found near the library entrance, left side",
      "images": [
        {
          "id": "6b2046c28d50a16f88537366",
          "url": "/api/v1/images/a14fce39-603b-4799-99b5-38f5039fe4cd.png"
        }
      ]
    },
    "reviewNote": null,
    "answers": [
      {
        "questionId": "6b2046c18d50a16f88537363",
        "questionText": "What color is the card inside?",
        "answerText": "The card inside is blue"
      }
    ],
    "claimant": {
      "id": "6b2046c18d50a16f88537358",
      "universityEmail": "owner@example.edu",
      "displayName": "Owner"
    },
    "reviewedBy": null,
    "privateDescription": "Contains a blue student card and 200 birr"
  }
}
```

**Response 403 (another student)**

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You cannot view this claim",
    "details": []
  }
}
```

## GET /users/me/claims

The user's own claims, newest first (short form). Query: `page`, `limit`.

**Response 200**

```json
{
  "data": [
    {
      "id": "6b2046c28d50a16f88537370",
      "status": "SUBMITTED",
      "submittedAt": "2026-12-14T19:42:58.131Z",
      "decidedAt": null,
      "item": {
        "id": "6b2046c18d50a16f88537361",
        "title": "Black leather wallet",
        "category": "WALLET_BAG",
        "status": "CLAIM_PENDING"
      }
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

## POST /claims/:id/withdraw

Claimant only, only while `SUBMITTED` or `UNDER_REVIEW` (`409` otherwise). Returns the claim with status `WITHDRAWN`.

## GET /admin/claims

Admin only. Query: `status` (optional), `page`, `limit`. Newest first, with the item title and the claimant.

**Response 200**

```json
{
  "data": [
    {
      "id": "6b2046c28d50a16f88537370",
      "status": "SUBMITTED",
      "submittedAt": "2026-12-14T19:42:58.131Z",
      "decidedAt": null,
      "item": {
        "id": "6b2046c18d50a16f88537361",
        "title": "Black leather wallet",
        "category": "WALLET_BAG",
        "status": "CLAIM_PENDING"
      },
      "claimant": {
        "id": "6b2046c18d50a16f88537358",
        "universityEmail": "owner@example.edu",
        "displayName": "Owner"
      }
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

## PATCH /admin/claims/:id

Admin only. Body: `{ "decision": "APPROVED" | "REJECTED", "note": "optional, max 500 characters" }`. An admin cannot review their own claim (`403`). A claim that is already decided returns `409`. Each decision is written to the audit log.

**Response 422 (bad decision)**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "decision",
        "message": "decision must be APPROVED or REJECTED"
      }
    ]
  }
}
```

**Response 200**

```json
{
  "data": {
    "id": "6b2046c28d50a16f88537370",
    "status": "APPROVED",
    "submittedAt": "2026-12-14T19:42:58.131Z",
    "decidedAt": "2026-12-14T19:42:58.259Z",
    "item": {
      "id": "6b2046c18d50a16f88537361",
      "title": "Black leather wallet",
      "category": "WALLET_BAG",
      "reportType": "FOUND",
      "status": "APPROVED",
      "description": "Found near the library entrance, left side",
      "images": [
        {
          "id": "6b2046c28d50a16f88537366",
          "url": "/api/v1/images/a14fce39-603b-4799-99b5-38f5039fe4cd.png"
        }
      ]
    },
    "reviewNote": "Answers match. Collect it at the security office.",
    "answers": [
      {
        "questionId": "6b2046c18d50a16f88537363",
        "questionText": "What color is the card inside?",
        "answerText": "The card inside is blue"
      }
    ],
    "claimant": {
      "id": "6b2046c18d50a16f88537358",
      "universityEmail": "owner@example.edu",
      "displayName": "Owner"
    },
    "reviewedBy": {
      "id": "6b2046c18d50a16f88537356",
      "universityEmail": "admin@example.edu",
      "displayName": "Administrator"
    },
    "privateDescription": "Contains a blue student card and 200 birr"
  }
}
```

**Response 409 (already decided)**

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "A claim that is APPROVED cannot change to APPROVED",
    "details": []
  }
}
```

## POST /admin/claims/:id/mark-returned

Admin only, only from `APPROVED`. Sets the claim and the item to `RETURNED`. This is a simple placeholder until the handover-code feature exists.

**Response 200**

```json
{
  "data": {
    "id": "6b2046c28d50a16f88537370",
    "status": "RETURNED",
    "submittedAt": "2026-12-14T19:42:58.131Z",
    "decidedAt": "2026-12-14T19:42:58.306Z",
    "item": {
      "id": "6b2046c18d50a16f88537361",
      "title": "Black leather wallet",
      "category": "WALLET_BAG",
      "reportType": "FOUND",
      "status": "RETURNED",
      "description": "Found near the library entrance, left side",
      "images": [
        {
          "id": "6b2046c28d50a16f88537366",
          "url": "/api/v1/images/a14fce39-603b-4799-99b5-38f5039fe4cd.png"
        }
      ]
    },
    "reviewNote": "Answers match. Collect it at the security office.",
    "answers": [
      {
        "questionId": "6b2046c18d50a16f88537363",
        "questionText": "What color is the card inside?",
        "answerText": "The card inside is blue"
      }
    ],
    "claimant": {
      "id": "6b2046c18d50a16f88537358",
      "universityEmail": "owner@example.edu",
      "displayName": "Owner"
    },
    "reviewedBy": {
      "id": "6b2046c18d50a16f88537356",
      "universityEmail": "admin@example.edu",
      "displayName": "Administrator"
    },
    "privateDescription": "Contains a blue student card and 200 birr"
  }
}
```

## Open decision

Who may review claims (the finder, an administrator or both) is still an open team decision (ADR-10). The rule is in one function, `canReviewClaim` in `src/services/adminClaimService.js`.
