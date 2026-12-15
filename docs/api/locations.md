# Campus locations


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
| GET | `/locations` | Public (active locations only) |
| GET | `/admin/locations` | Admin (all locations, including inactive) |
| POST | `/admin/locations` | Admin |
| PATCH | `/admin/locations/:id` | Admin |

A location has: `id`, `name`, `buildingCode` (or `null`), `isActive`. Names are unique, ignoring capital letters.

## GET /locations

Sorted by name. Use it for the location dropdown on report forms and for search filters.

**Response 200**

```json
{
  "data": [
    {
      "id": "6b2046c18d50a16f8853735d",
      "name": "Cafeteria",
      "buildingCode": null,
      "isActive": true
    },
    {
      "id": "6b2046c18d50a16f8853735b",
      "name": "Library",
      "buildingCode": "LIB-1",
      "isActive": true
    }
  ]
}
```

## GET /admin/locations

Same shape, but also lists inactive locations so an admin can re-activate them.

**Response 200**

```json
{
  "data": [
    {
      "id": "6b2046c18d50a16f8853735d",
      "name": "Cafeteria",
      "buildingCode": null,
      "isActive": true
    },
    {
      "id": "6b2046c18d50a16f8853735b",
      "name": "Library",
      "buildingCode": "LIB-1",
      "isActive": true
    }
  ]
}
```

## POST /admin/locations

| Field | Rule |
| --- | --- |
| `name` | required, 2 to 80 characters |
| `buildingCode` | optional, max 20 characters |
| `isActive` | optional boolean (default `true`) |

**Response 201**

```json
{
  "data": {
    "id": "6b2046c18d50a16f8853735b",
    "name": "Library",
    "buildingCode": "B1",
    "isActive": true
  }
}
```

**Response 409 (name already exists)**

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "A location with this name already exists",
    "details": []
  }
}
```

## PATCH /admin/locations/:id

Send at least one of `name`, `buildingCode`, `isActive`. To hide a location, send `{ "isActive": false }`.

**Response 200**

```json
{
  "data": {
    "id": "6b2046c18d50a16f8853735b",
    "name": "Library",
    "buildingCode": "LIB-1",
    "isActive": true
  }
}
```

Every create and update is written to the audit log (`LOCATION_CREATED`, `LOCATION_UPDATED`).
