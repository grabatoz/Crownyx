# Backend: Branding – Arabic Fields for "Why Choose" Section

## Summary
Add Arabic translations for the "Why Choose Our Products" section in the branding/settings public API response. The same icon is used for both languages.

---

## API Schema

### GET /settings/branding/public (or equivalent public branding endpoint)

Add these fields to the branding response:

#### Section-level

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| whyChooseTitleAr | string | no | Section title in Arabic |
| whyChooseSubtitleAr | string | no | Section subtitle in Arabic |

#### Per feature card in `whyChooseFeatures`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| titleAr | string | no | Card title in Arabic |
| descriptionAr | string | no | Card description in Arabic |

Existing fields (`icon`, `title`, `description`) stay as they are. The same `icon` is used for both languages.

---

## Example Response

```json
{
  "whyChooseTitle": "Why Choose Our Products",
  "whyChooseSubtitle": "Discover what makes our products stand out from the competition.",
  "whyChooseTitleAr": "لماذا تختار منتجاتنا",
  "whyChooseSubtitleAr": "اكتشف ما يجعل منتجاتنا تبرز من المنافسة.",
  "whyChooseFeatures": [
    {
      "icon": "zap",
      "title": "Advanced Technology",
      "description": "Cutting-edge innovation for superior performance.",
      "titleAr": "تقنية متقدمة",
      "descriptionAr": "ابتكارات حديثة لأداء متفوق."
    },
    {
      "icon": "sparkles",
      "title": "Premium Quality",
      "description": "Built with the finest materials and craftsmanship.",
      "titleAr": "جودة متميزة",
      "descriptionAr": "مصممة بأفضل المواد والحرفية."
    }
  ]
}
```

---

## CMS PATCH /settings/branding

The CMS will send these fields when saving:

- `whyChooseTitleAr`
- `whyChooseSubtitleAr`
- `whyChooseFeatures` (each item may include `titleAr`, `descriptionAr`)

Store and return these in the branding response as documented above.
