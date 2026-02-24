# Backend: Users API specification

---

## Message for backend

**We need a Users API for the CMS so we can manage admin users.**

Please implement the endpoints below. Paths are relative to the API base (e.g. `/api/v1`).

**Endpoints:**

| Action   | Method | Path           |
|----------|--------|----------------|
| List     | GET    | `/users`       |
| Get one  | GET    | `/users/:id`   |
| Create   | POST   | `/users`       |
| Update   | PATCH  | `/users/:id`   |
| Delete   | DELETE | `/users/:id`   |

**Important:**

- **Create:** Body must accept `name`, `email`, `password`, and optionally `role` (`admin` | `editor` | `viewer`) and `active` (boolean, default `true`). Store hashed password; never return it.
- **Update:** Body can accept any of `name`, `email`, `password`, `role`, `active`. We use this for the **active/inactive toggle** – we send `PATCH /users/:id` with `{ "active": true }` or `{ "active": false }`. When `active` is `false`, the user must not be able to sign in (reject at login).
- **User object in responses:** Must include `id`, `name`, `email`, `role`, `active`, `createdAt`, `updatedAt`. No password or passwordHash.

Full request/response details are in the sections below.

---

## Full specification

Paths relative to your API base (e.g. `/api/v1`).

---

## Endpoints

| Action   | Method | Path           |
|----------|--------|----------------|
| List     | GET    | `/users`       |
| Get one  | GET    | `/users/:id`   |
| Create   | POST   | `/users`       |
| Update   | PATCH  | `/users/:id`   |
| Delete   | DELETE | `/users/:id`   |

---

## 1. List users

**Request:** `GET /users`

**Response:** `200 OK`

- Body: array of user objects, or `{ "data": [ ... ] }` / `{ "users": [ ... ] }`

---

## 2. Get single user

**Request:** `GET /users/:id`

**Response:** `200 OK` – single user object (do not include password hash).

---

## 3. Create user

**Request:** `POST /users`  
**Body (JSON):**

```json
{
  "name": "string",
  "email": "string",
  "password": "string",
  "role": "admin | editor | viewer",
  "active": true
}
```

- `name`, `email`, `password` required. `role` optional (default e.g. `admin`). `active` optional (default `true`).
- Store hashed password; never return password in response.

**Response:** `201 Created` – created user object (no password).

---

## 4. Update user

**Request:** `PATCH /users/:id`  
**Body (JSON):** all fields optional

```json
{
  "name": "string",
  "email": "string",
  "password": "string",
  "role": "admin | editor | viewer",
  "active": true
}
```

- If `password` is sent and non-empty, update the user’s password (store hashed). `active` toggles whether the user can sign in.

**Response:** `200 OK` – updated user object (no password).

---

## 5. Delete user

**Request:** `DELETE /users/:id`

**Response:** `204 No Content` or `200 OK` with no body.

---

## User object shape (for list / get / create / update response)

```json
{
  "id": "string",
  "name": "string",
  "email": "string",
  "role": "admin | editor | viewer",
  "active": true,
  "createdAt": "ISO 8601 string",
  "updatedAt": "ISO 8601 string"
}
```

- `active`: boolean – when `false`, the user should not be able to sign in. Default `true` if omitted.
- Do not include `password` or `passwordHash` in any response.
