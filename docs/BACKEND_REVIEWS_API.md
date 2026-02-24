# Backend: Reviews API specification

**Message for backend team:**  
The CMS Reviews page calls your API for listing, creating, editing, approving, rejecting, and deleting reviews. Please implement the endpoints below with the **request** (method, path, query, body) and **response** (status and body shape) as specified. The list endpoint must support **pagination** (`page`, `limit`), **search** (`search` in customer name, title, comment), and **filters** (`status`, `rating`, and optionally `productId`, `dateFrom`, `dateTo`). All paths are relative to your API base (e.g. `/api/v1`).

---

## Base URL

All paths are relative to your API base (e.g. `/api/v1`).

---

## 1. List reviews (with pagination, search, filters)

**Request**

- **Method:** `GET`
- **Path:** `/reviews`
- **Example:** `GET /reviews?page=1&limit=10&search=john&status=PENDING&rating=5`
- **Query parameters:**

| Parameter | Type   | Required | Description |
|-----------|--------|----------|-------------|
| `page`    | number | No       | Page number (1-based). Default: `1`. |
| `limit`   | number | No       | Items per page. Default: `10`. |
| `search`  | string | No       | Search in customer name, title, and comment (case-insensitive). |
| `status`  | string | No       | Filter by status: `PENDING`, `APPROVED`, or `REJECTED`. |
| `rating`  | number | No       | Filter by rating (1–5). |
| `productId` | string | No     | Filter by product ID. |
| `dateFrom` | string | No      | Filter reviews created on or after this date (ISO 8601, e.g. `2025-01-01`). |
| `dateTo`   | string | No      | Filter reviews created on or before this date (ISO 8601). |

**Response**

- **Status:** `200 OK`
- **Body:** JSON object with a **data** array and a **meta** object for pagination.

```json
{
  "data": [
    {
      "id": "string",
      "productId": "string | null",
      "product": { "id": "string", "name": "string" } | null,
      "customerName": "string",
      "customerEmail": "string | null",
      "rating": 1,
      "title": "string | null",
      "comment": "string | null",
      "description": "string | null",
      "images": ["string"],
      "status": "PENDING | APPROVED | REJECTED",
      "createdAt": "ISO 8601 string",
      "updatedAt": "ISO 8601 string"
    }
  ],
  "meta": {
    "total": 0,
    "page": 1,
    "limit": 10,
    "totalPages": 0
  }
}
```

- `meta.total`: total number of reviews matching the filters (before pagination).
- `meta.page`: current page.
- `meta.limit`: page size.
- `meta.totalPages`: total number of pages.

---

## 2. Get single review

**Request**

- **Method:** `GET`
- **Path:** `/reviews/:id`

**Response**

- **Status:** `200 OK`
- **Body:** Single review object (same shape as an element of `data` above).

---

## 3. Create review

**Request**

- **Method:** `POST`
- **Path:** `/reviews`
- **Body:** JSON

```json
{
  "productId": "string | null",
  "customerName": "string",
  "customerEmail": "string | null",
  "rating": 5,
  "title": "string | null",
  "comment": "string | null",
  "description": "string | null",
  "images": ["string"],
  "status": "PENDING | APPROVED | REJECTED"
}
```

- `customerName` is required. `images` is an array of image URLs (or paths) already uploaded via your media API.

**Response**

- **Status:** `201 Created`
- **Body:** Created review object (same shape as list item).

---

## 4. Update review

**Request**

- **Method:** `PATCH`
- **Path:** `/reviews/:id`
- **Body:** JSON (same as create; all fields optional for partial update).

```json
{
  "productId": "string | null",
  "customerName": "string",
  "customerEmail": "string | null",
  "rating": 5,
  "title": "string | null",
  "comment": "string | null",
  "description": "string | null",
  "images": ["string"],
  "status": "PENDING | APPROVED | REJECTED"
}
```

**Response**

- **Status:** `200 OK`
- **Body:** Updated review object.

---

## 5. Approve review

**Request**

- **Method:** `PUT`
- **Path:** `/reviews/:id/approve`
- **Body:** Empty or `{}`

**Response**

- **Status:** `200 OK`
- **Body:** Updated review object with `status: "APPROVED"`.

---

## 6. Reject review

**Request**

- **Method:** `PUT`
- **Path:** `/reviews/:id/reject`
- **Body:** Empty or `{}`

**Response**

- **Status:** `200 OK`
- **Body:** Updated review object with `status: "REJECTED"`.

---

## 7. Delete review

**Request**

- **Method:** `DELETE`
- **Path:** `/reviews/:id`

**Response**

- **Status:** `204 No Content` or `200 OK` with no body / empty body.

---

## Summary

| Action   | Method | Path                    |
|----------|--------|-------------------------|
| List     | GET    | `/reviews`              |
| Get one  | GET    | `/reviews/:id`           |
| Create   | POST   | `/reviews`               |
| Update   | PATCH  | `/reviews/:id`           |
| Approve  | PUT    | `/reviews/:id/approve`   |
| Reject   | PUT    | `/reviews/:id/reject`    |
| Delete   | DELETE | `/reviews/:id`           |

The CMS sends `page`, `limit`, `search`, `status`, and `rating` on the list endpoint. Supporting `productId`, `dateFrom`, and `dateTo` is optional but recommended for future filter UI.
