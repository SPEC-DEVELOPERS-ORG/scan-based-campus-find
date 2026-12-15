# Items (lost and found reports)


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
| POST | `/items` | Signed in |
| GET | `/items` | Public (search and filters) |
| GET | `/items/:id` | Public safe fields; the reporter and admins see more |
| PATCH | `/items/:id` | Reporter (while status is `OPEN`) |
| POST | `/items/:id/close` | Reporter (lost items only) |
| POST | `/items/:id/images` | Reporter |
| GET | `/images/:key` | Public if the report is listed, else reporter or admin |
| GET | `/items/:id/verification-questions` | Signed in |
| GET | `/users/me/items` | Signed in |
| GET | `/admin/items/unlisted` | Admin |

## Values

| Field | Values |
| --- | --- |
| `reportType` | `LOST`, `FOUND` |
| `category` | `ELECTRONICS`, `WALLET_BAG`, `KEYS`, `CLOTHING`, `BOOKS`, `ID_DOCUMENT`, `OTHER` |
| `status` (found items) | `OPEN` → `CLAIM_PENDING` → `APPROVED` → `RETURNED` (also `EXPIRED`, `DISPOSED`) |
| `status` (lost items) | `OPEN`, `CLOSED` |

## Item response

| Field | Who sees it |
| --- | --- |
| `id`, `reportType`, `title`, `category`, `description`, `location { id, name }`, `eventDate`, `status`, `images [{ id, url }]`, `createdAt` | everyone |
| `isMine` | signed-in users |
| `isPubliclyListed`, `identifierHint`, `privateDescription`, `verificationQuestions [{ id, text }]` | the reporter and admins |
| `reporter { id, universityEmail, displayName }` | admins |

Image `url` values are paths such as `/api/v1/images/3f2c….png`. Put the API address in front of them (for example `http://localhost:5000`) when you show them in `<img>`.

## POST /items

Only these fields are read. `reporter`, `status` and `isPubliclyListed` are **never** taken from the request.

| Field | Rule |
| --- | --- |
| `reportType` | required |
| `title` | required, 3 to 100 characters |
| `category` | required |
| `description` | optional, max 1000 characters (public text: do not write details only the owner knows) |
| `location` | required, id of an **active** campus location |
| `eventDate` | required, not in the future |
| `privateDescription` | FOUND only, max 1000 characters (only the reporter and admins see it) |
| `verificationQuestions` | FOUND only: **1 or 2** questions of 5 to 200 characters (optional for `ID_DOCUMENT`). Rejected for LOST |
| `identifierHint` | optional, max 4 characters (the last digits of an ID, never the full number) |

**ID cards and documents (`category: "ID_DOCUMENT"`):** the report is never listed publicly (`isPubliclyListed` is `false`), and the title or description may not contain 6 or more digits in a row (`422`).

**Response 201**

```json
{
  "data": {
    "id": "6b2046c18d50a16f88537361",
    "reportType": "FOUND",
    "title": "Black leather wallet",
    "category": "WALLET_BAG",
    "description": "Found near the library entrance",
    "location": {
      "id": "6b2046c18d50a16f8853735b",
      "name": "Library"
    },
    "eventDate": "2026-12-10T09:00:00.000Z",
    "status": "OPEN",
    "images": [],
    "createdAt": "2026-12-14T19:42:57.960Z",
    "isMine": true,
    "isPubliclyListed": true,
    "identifierHint": null,
    "privateDescription": "Contains a blue student card and 200 birr",
    "verificationQuestions": [
      {
        "id": "6b2046c18d50a16f88537363",
        "text": "What color is the card inside?"
      }
    ]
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
        "field": "title",
        "message": "Title must be at least 3 characters"
      },
      {
        "field": "verificationQuestions",
        "message": "Add 1 or 2 verification questions that only the real owner can answer"
      }
    ]
  }
}
```

**Response 201 (an ID document: not listed publicly)**

```json
{
  "data": {
    "id": "6b2046c28d50a16f88537369",
    "reportType": "FOUND",
    "title": "Student ID card",
    "category": "ID_DOCUMENT",
    "description": "Found in the cafeteria",
    "location": {
      "id": "6b2046c18d50a16f8853735b",
      "name": "Library"
    },
    "eventDate": "2026-12-11T09:00:00.000Z",
    "status": "OPEN",
    "images": [],
    "createdAt": "2026-12-14T19:42:58.052Z",
    "isMine": true,
    "isPubliclyListed": false,
    "identifierHint": "4821"
  }
}
```

**Response 422 (an ID number in the description)**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "description",
        "message": "Do not include ID numbers. Use identifierHint for the last 4 characters only."
      }
    ]
  }
}
```

## GET /items

Only reports that are listed **and** have status `OPEN` or `CLAIM_PENDING` are returned, newest first. Private data is never included.

| Query | Rule |
| --- | --- |
| `q` | text search in title and description, max 100 characters |
| `category`, `reportType` | one of the values above |
| `location` | location id |
| `dateFrom`, `dateTo` | filters `eventDate` (dateFrom must not be after dateTo) |
| `page`, `limit` | default 1 and 20, limit max 50 |

Bad values (including things like `category[$ne]=KEYS`) return `422`.

**Response 200**

```json
{
  "data": [
    {
      "id": "6b2046c18d50a16f88537361",
      "reportType": "FOUND",
      "title": "Black leather wallet",
      "category": "WALLET_BAG",
      "description": "Found near the library entrance",
      "location": {
        "id": "6b2046c18d50a16f8853735b",
        "name": "Library"
      },
      "eventDate": "2026-12-10T09:00:00.000Z",
      "status": "OPEN",
      "images": [],
      "createdAt": "2026-12-14T19:42:57.960Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

## GET /items/:id

Visitors get the public view. The reporter and admins also get the private fields. A report that is not listed, or whose status is not `OPEN`/`CLAIM_PENDING`, returns `404` for everyone except the reporter and admins.

**Response 200 (visitor)**

```json
{
  "data": {
    "id": "6b2046c18d50a16f88537361",
    "reportType": "FOUND",
    "title": "Black leather wallet",
    "category": "WALLET_BAG",
    "description": "Found near the library entrance",
    "location": {
      "id": "6b2046c18d50a16f8853735b",
      "name": "Library"
    },
    "eventDate": "2026-12-10T09:00:00.000Z",
    "status": "OPEN",
    "images": [],
    "createdAt": "2026-12-14T19:42:57.960Z"
  }
}
```

**Response 200 (the reporter)**

```json
{
  "data": {
    "id": "6b2046c18d50a16f88537361",
    "reportType": "FOUND",
    "title": "Black leather wallet",
    "category": "WALLET_BAG",
    "description": "Found near the library entrance",
    "location": {
      "id": "6b2046c18d50a16f8853735b",
      "name": "Library"
    },
    "eventDate": "2026-12-10T09:00:00.000Z",
    "status": "OPEN",
    "images": [],
    "createdAt": "2026-12-14T19:42:57.960Z",
    "isMine": true,
    "isPubliclyListed": true,
    "identifierHint": null,
    "privateDescription": "Contains a blue student card and 200 birr",
    "verificationQuestions": [
      {
        "id": "6b2046c18d50a16f88537363",
        "text": "What color is the card inside?"
      }
    ]
  }
}
```

**Response 404**

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Item not found",
    "details": []
  }
}
```

## PATCH /items/:id

Reporter only, and only while `status` is `OPEN` (`409` otherwise). Editable: `title`, `description`, `location`, `eventDate` (send at least one). Other fields are ignored.

**Response 200**

```json
{
  "data": {
    "id": "6b2046c18d50a16f88537361",
    "reportType": "FOUND",
    "title": "Black leather wallet",
    "category": "WALLET_BAG",
    "description": "Found near the library entrance, left side",
    "location": {
      "id": "6b2046c18d50a16f8853735b",
      "name": "Library"
    },
    "eventDate": "2026-12-10T09:00:00.000Z",
    "status": "OPEN",
    "images": [],
    "createdAt": "2026-12-14T19:42:57.960Z",
    "isMine": true,
    "isPubliclyListed": true,
    "identifierHint": null,
    "privateDescription": "Contains a blue student card and 200 birr",
    "verificationQuestions": [
      {
        "id": "6b2046c18d50a16f88537363",
        "text": "What color is the card inside?"
      }
    ]
  }
}
```

## POST /items/:id/close

Reporter only, **LOST** reports only (`409` for found items or when already closed). Sets `status` to `CLOSED`.

**Response 200**

```json
{
  "data": {
    "id": "6b2046c28d50a16f8853736a",
    "reportType": "LOST",
    "title": "Blue backpack",
    "category": "OTHER",
    "description": "Lost on Monday",
    "location": {
      "id": "6b2046c18d50a16f8853735b",
      "name": "Library"
    },
    "eventDate": "2026-12-08T09:00:00.000Z",
    "status": "CLOSED",
    "images": [],
    "createdAt": "2026-12-14T19:42:58.074Z",
    "isMine": true,
    "isPubliclyListed": true,
    "identifierHint": null
  }
}
```

## POST /items/:id/images

Reporter only, while the report is `OPEN`. Send `multipart/form-data` with the file field named **`images`**.

| Rule | Value |
| --- | --- |
| Types | JPEG, PNG, WebP (the real file content is checked, not the file name) |
| Size | max 5 MB per image |
| Count | max 3 images per report in total (`422` beyond that) |

If one file is invalid, nothing is saved.

**Response 201**

```json
{
  "data": {
    "id": "6b2046c18d50a16f88537361",
    "reportType": "FOUND",
    "title": "Black leather wallet",
    "category": "WALLET_BAG",
    "description": "Found near the library entrance, left side",
    "location": {
      "id": "6b2046c18d50a16f8853735b",
      "name": "Library"
    },
    "eventDate": "2026-12-10T09:00:00.000Z",
    "status": "OPEN",
    "images": [
      {
        "id": "6b2046c28d50a16f88537366",
        "url": "/api/v1/images/a14fce39-603b-4799-99b5-38f5039fe4cd.png"
      }
    ],
    "createdAt": "2026-12-14T19:42:57.960Z",
    "isMine": true,
    "isPubliclyListed": true,
    "identifierHint": null,
    "privateDescription": "Contains a blue student card and 200 birr",
    "verificationQuestions": [
      {
        "id": "6b2046c18d50a16f88537363",
        "text": "What color is the card inside?"
      }
    ]
  }
}
```

## GET /images/:key

Streams the image with the right content type. `404` when the report is not listed (unless you are the reporter or an admin) or the key is unknown.

## GET /items/:id/verification-questions

Signed in. Returns only the question ids and texts (never private details or answers). Works for listed FOUND reports that are `OPEN` or `CLAIM_PENDING`; everything else is `404`. Use these ids when you submit a claim.

**Response 200**

```json
{
  "data": [
    {
      "id": "6b2046c18d50a16f88537363",
      "text": "What color is the card inside?"
    }
  ]
}
```

## GET /users/me/items

The signed-in user's own reports in every status (including unlisted ones). Query: `page`, `limit`.

**Response 200**

```json
{
  "data": [
    {
      "id": "6b2046c18d50a16f88537361",
      "reportType": "FOUND",
      "title": "Black leather wallet",
      "category": "WALLET_BAG",
      "description": "Found near the library entrance, left side",
      "location": {
        "id": "6b2046c18d50a16f8853735b",
        "name": "Library"
      },
      "eventDate": "2026-12-10T09:00:00.000Z",
      "status": "OPEN",
      "images": [
        {
          "id": "6b2046c28d50a16f88537366",
          "url": "/api/v1/images/a14fce39-603b-4799-99b5-38f5039fe4cd.png"
        }
      ],
      "createdAt": "2026-12-14T19:42:57.960Z",
      "isMine": true,
      "isPubliclyListed": true,
      "identifierHint": null
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

## GET /admin/items/unlisted

Admin only. Reports that are not listed publicly (ID cards and documents), with private details and the reporter. Query: `page`, `limit`. "Notify the owner" is not built yet (it needs the email provider decision).

**Response 200**

```json
{
  "data": [
    {
      "id": "6b2046c28d50a16f88537369",
      "reportType": "FOUND",
      "title": "Student ID card",
      "category": "ID_DOCUMENT",
      "description": "Found in the cafeteria",
      "location": {
        "id": "6b2046c18d50a16f8853735b",
        "name": "Library"
      },
      "eventDate": "2026-12-11T09:00:00.000Z",
      "status": "OPEN",
      "images": [],
      "createdAt": "2026-12-14T19:42:58.052Z",
      "isMine": false,
      "isPubliclyListed": false,
      "identifierHint": "4821",
      "reporter": {
        "id": "6b2046c18d50a16f88537357",
        "universityEmail": "finder@example.edu",
        "displayName": "Finder"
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

