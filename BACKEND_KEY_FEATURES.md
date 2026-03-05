# Backend: Key Features – Single Value (Array of Strings)

## Summary
**Key Features** for products are now **single-value only** (no label/value pairs). Each key feature is a plain string. The frontend sends `keyFeatures` as an **array of strings**.

---

## API Changes

### 1. Product Create – `POST /products`
**Request body:** `keyFeatures` is an array of strings (optional).

```json
{
  "name": "...",
  "sku": "...",
  "price": 12.99,
  "catalogueId": "...",
  "specifications": [{ "label": "Material", "value": "HDPE", "order": 0 }],
  "keyFeatures": [
    "ANSI Z89.1 certified",
    "UV resistant shell",
    "Adjustable ratchet suspension"
  ],
  "featureDetails": [...],
  ...
}
```

### 2. Product Update – `PATCH /products/:id`
Same as create: `keyFeatures` is an array of strings.

### 3. Product Detail – `GET /products/admin/:id` and `GET /products/:id`
Return `keyFeatures` as an array of strings:

```json
{
  "id": "...",
  "name": "Safety Helmet Pro",
  "specifications": [{ "label": "Material", "value": "HDPE", "order": 0 }],
  "keyFeatures": [
    "ANSI Z89.1 certified",
    "UV resistant shell",
    "Adjustable ratchet suspension"
  ],
  "featureDetails": [...],
  ...
}
```

---

## Data Structure

| Field        | Type           | Required | Description                                  |
|--------------|----------------|----------|----------------------------------------------|
| keyFeatures  | string[]       | no       | Array of feature strings. Order = array index. |

**Backward compatibility:** If existing data uses `[{ value: "..." }]`, the frontend accepts both. For new/updated data, prefer returning a plain array of strings.

---

## Bulk Import (Excel)
If product bulk import is supported, add a **Key Features** column. Format: semicolon-separated values, e.g. `ANSI certified; UV resistant; 4-point chin strap`.

---

## Notes
- **Specifications** remain label+value pairs: `[{ label, value, order }]`.
- **Key Features** are simple bullet-point style: `["item1", "item2", ...]`.
- Optional; products can have no key features.
