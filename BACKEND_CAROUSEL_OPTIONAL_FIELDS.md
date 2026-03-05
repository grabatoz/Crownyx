# Backend: Carousel – Title, Sub-title, Description Now Optional

## Summary
The Carousel slide form has been updated. **Title**, **Sub-title**, and **Description** (English and Arabic) are now **optional** in the CMS. Only **Media** (image or video) remains required.

---

## Fields Now Optional

| Field | English | Arabic |
|-------|---------|--------|
| Title | `title` | `titleAr` |
| Sub-title | `subTitle` | `subTitleAr` |
| Description | `description` | `descriptionAr` |

---

## API Changes

### Create – `POST /carousel/slides`
- Accept `title`, `titleAr`, `subTitle`, `subTitleAr`, `description`, `descriptionAr` as **optional** (can be `null`, `undefined`, or empty string).
- These fields may be omitted from the request.

### Update – `PATCH /carousel/slides/:id`
- Same as create: treat the above fields as optional.

### Validation
- **Required:** `mediaUrl` (or equivalent media field).
- **Optional:** All text fields including title, sub-title, description (EN/AR).

---

## Example Payload (minimal – media only)

```json
{
  "mediaUrl": "https://example.com/slide.jpg",
  "mediaType": "image",
  "displayOrder": 0,
  "isActive": true
}
```

---

## Bulk Import (Excel)
If carousel slides are imported via Excel, **Title**, **Sub-title**, and **Description** columns should be treated as optional (rows may be empty).
