# Backend: Key Features Support for Products

## Summary
A new **"Key Features"** tab has been added to the Product form in the CMS. The frontend now sends and expects a `keyFeatures` field on product create/update and product detail responses.

---

## API Changes Required

### 1. Product Create – `POST /products`
**Request body:** Add support for `keyFeatures` (optional).

```json
{
  "name": "...",
  "sku": "...",
  "price": 12.99,
  "catalogueId": "...",
  "description": "...",
  "specifications": [{ "label": "Material", "value": "Steel", "order": 0 }],
  "keyFeatures": [
    { "label": "Certification", "value": "ANSI Z89.1", "order": 0 },
    { "label": "Shell", "value": "UV resistant", "order": 1 }
  ],
  "featureDetails": [...],
  ...
}
```

### 2. Product Update – `PATCH /products/:id`
Same as create: accept `keyFeatures` in the request body.

### 3. Product Detail – `GET /products/admin/:id` and `GET /products/:id`
Include `keyFeatures` in the response:

```json
{
  "id": "...",
  "name": "Safety Helmet Pro",
  "specifications": [{ "label": "Material", "value": "HDPE", "order": 0 }],
  "keyFeatures": [
    { "label": "Certification", "value": "ANSI Z89.1", "order": 0 },
    { "label": "Shell", "value": "UV resistant", "order": 1 }
  ],
  "featureDetails": [...],
  ...
}
```

---

## Data Structure

| Field   | Type   | Required | Description                          |
|---------|--------|----------|--------------------------------------|
| label   | string | yes      | Feature label (e.g. "Certification") |
| value   | string | yes      | Feature value (e.g. "ANSI Z89.1")    |
| order   | number | yes      | Display order (0, 1, 2, …)           |

Empty entries (both `label` and `value` empty) are filtered out on the frontend before submit.

---

## Bulk Import (Excel)
If product bulk import is supported, consider adding a **Key Features** column. Format could be similar to Specifications, e.g. `Label1:Value1; Label2:Value2` or whatever convention you use for specs.

---

## Notes
- Structure matches `specifications`: array of `{ label, value, order }`.
- Used for highlights (e.g. certifications, key attributes) separate from full specifications.
- Optional; products can have no key features.
