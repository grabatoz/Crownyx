# Product variants + bulk upload – design

## Problem

- Today: **one product = one SKU, one price** (single version). No way to have “T-Shirt” with variants S/Red, M/Blue, etc.
- You want **one product with multiple versions** (variants) and **bulk upload**.
- You want to avoid users having to **manually map** “which rows are versions of which product”.

## Approach: product key in the file

**Rule:** In the bulk file, **rows that share the same Product Name (or Product Key) = one product**. Each row = **one variant** of that product. No separate “map versions to product” step.

Example CSV:

| Product Name | SKU      | Price | Discount | Option    | Catalogue |
|-------------|----------|-------|----------|-----------|-----------|
| Cotton T-Shirt | TSH-S-RED  | 29.99 | 10       | S / Red   | Apparel   |
| Cotton T-Shirt | TSH-M-RED  | 29.99 | 10       | M / Red   | Apparel   |
| Cotton T-Shirt | TSH-L-BLUE | 32.99 | 0        | L / Blue  | Apparel   |
| Wireless Mouse | MOUSE-001  | 24.99 | 0        | Standard  | Electronics |

Result:

- **1 product** “Cotton T-Shirt” with **3 variants** (S/Red, M/Red, L/Blue).
- **1 product** “Wireless Mouse” with **1 variant** (Standard).

So: **group by Product Name** (or a dedicated “Product Key” column). No manual mapping.

---

## 1. Data model (backend)

### Product (parent)

- One record per “product” (e.g. Cotton T-Shirt).
- **Shared fields:** name, catalogueId, brand, tagline, description, status, isFeatured, hasDetailPage, images (shared), specifications, features, featureDetails, etc.
- **No** SKU/price on Product; those live on variants.

### ProductVariant (child)

- One record per version (e.g. S/Red, M/Blue).
- **Fields:** productId, sku (unique), price, discount, optionLabel (e.g. "S / Red"), stock (optional), sortOrder.
- Optional: variant-specific image later.

So: **Product 1–many ProductVariant**. One product with multiple versions = one Product + many ProductVariants.

---

## 2. Bulk upload file format (CSV)

Recommended columns (user can map column names in the CMS if headers differ):

| Column         | Required | Description |
|----------------|----------|-------------|
| **Product Name** (or Product Key) | Yes | Rows with the same value = same product. |
| **SKU**        | Yes      | Unique per variant. |
| **Price**      | Yes      | Per variant. |
| **Discount**   | No       | Default 0. |
| **Option**     | No       | e.g. "S / Red", "500ml". Shown as variant label. |
| **Catalogue**  | Yes*     | Catalogue title or ID. *If missing, use a default or reject. |
| **Brand**      | No       | Applied to product (same for all variants). |
| **Tagline**    | No       | Same for all variants. |
| **Description**| No       | Same for all variants. |

- **First row** can be headers; CMS lets user **assign** “which column is Product Name, which is SKU, …” (one-time mapping).
- **Grouping:** Rows with the same **Product Name** (after trim, case-insensitive or exact—your choice) become one product; each row becomes one variant.
- No need for a separate “version” or “variant group” column: **Product Name is the group**.

---

## 3. Bulk import flow (CMS)

1. **Upload:** User uploads CSV (or Excel).
2. **Parse & map columns:**  
   - Auto-detect headers.  
   - User assigns: “This column = Product Name, this = SKU, this = Price, this = Option, this = Catalogue”, etc.  
   - No “map variant to product” step—Product Name column does that.
3. **Preview:**  
   - “We will create **N products** with **M total variants**.”  
   - Optional table: product name → list of variants (SKU, price, option).  
   - Validation errors (e.g. duplicate SKU, missing required) shown here.
4. **Import:**  
   - Call backend **bulk import** API (see below).  
   - Show success / partial failure (e.g. “3 products created, 1 row failed: duplicate SKU”).

This keeps mapping simple: **only column-to-field mapping**; product ↔ variant grouping is by **Product Name**.

---

## 4. Backend API (for backend team)

### 4.1 Product CRUD (with variants)

- **GET /products/admin**  
  - Returns products; each product includes `variants: [{ id, sku, price, discount, optionLabel, stock?, sortOrder }]`.  
  - List can show one row per product with variant count, or one row per variant (with product name)—your choice.

- **GET /products/admin/:id**  
  - Product + all its variants.

- **POST /products**  
  - Body: product-level fields (name, catalogueId, brand, tagline, description, status, images, …) **and** `variants: [{ sku, price, discount, optionLabel?, stock? }]`.  
  - Creates one product and N variants.

- **PATCH /products/:id**  
  - Update product-level fields; optionally replace/update variants (e.g. send `variants: [...]`).

- **DELETE /products/:id**  
  - Delete product and its variants (or soft-delete).

### 4.2 Bulk import

- **POST /products/bulk-import** (or **POST /products/import**)  
  - **Body:** JSON array of “product groups”, each with shared product fields + variants.  
  - Example:

```json
[
  {
    "name": "Cotton T-Shirt",
    "catalogueId": "cat-1",
    "brand": "Acme",
    "tagline": "Comfort fit",
    "description": "...",
    "status": "DRAFT",
    "variants": [
      { "sku": "TSH-S-RED", "price": 29.99, "discount": 10, "optionLabel": "S / Red" },
      { "sku": "TSH-M-RED", "price": 29.99, "discount": 10, "optionLabel": "M / Red" },
      { "sku": "TSH-L-BLUE", "price": 32.99, "discount": 0, "optionLabel": "L / Blue" }
    ]
  },
  {
    "name": "Wireless Mouse",
    "catalogueId": "cat-2",
    "variants": [
      { "sku": "MOUSE-001", "price": 24.99, "discount": 0, "optionLabel": "Standard" }
    ]
  }
]
```

- **Response:** e.g. `{ created: number, failed: number, errors: [{ row?, message }] }` or list of created product IDs.

The CMS will:
1. Parse CSV.
2. Group rows by Product Name.
3. Build the JSON above (one object per product, with `variants` from each row in that group).
4. Call this endpoint.

So **the backend does not need to know about CSV**; it only receives already-grouped product + variants.

---

## 5. Why this avoids “mapping versions to product”

- **Product** is identified in the file by **Product Name** (or Product Key).
- **Same Product Name** → same product; **each row** → one variant.
- User only maps columns once (“This column = Product Name, this = SKU, …”). No extra step to “attach” variants to a product.
- Optional: allow a **Product Key** column (e.g. internal code) instead of name, so two products can have the same display name but different keys. For most cases, Product Name is enough.

---

## 6. Summary

| Topic | Decision |
|-------|----------|
| **One product, multiple versions** | Product (parent) + ProductVariant (child) with sku, price, discount, optionLabel. |
| **Bulk upload** | CSV with Product Name, SKU, Price, Option, Catalogue, etc. |
| **Grouping** | Rows with the same Product Name = one product; each row = one variant. |
| **User mapping** | Only column → field (Product Name, SKU, Price, …). No manual “map variant to product”. |
| **Backend** | Product CRUD with `variants[]`; bulk import API accepting array of { product fields + variants[] }. |

Next implementation steps can be: (1) Backend: Product + ProductVariant model and CRUD + bulk-import API. (2) CMS: Update product form to support variants; add “Bulk import” page (upload CSV → column mapping → preview → call bulk-import API).
