/**
 * Parse an Excel file (.xlsx, .xls) and return an array of row objects.
 * First row is treated as headers; each subsequent row becomes an object with header keys.
 * xlsx is loaded on-demand to reduce initial bundle size.
 * @param {File} file - Excel file
 * @returns {Promise<{ headers: string[], rows: Record<string, unknown>[] }>}
 */
export async function parseExcelFile(file) {
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];
  const data = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
    raw: false,
  });

  if (!data.length) {
    return { headers: [], rows: [] };
  }

  const rawHeaders = (data[0] || []).map((h) => String(h ?? '').trim());
  const headers = rawHeaders.map((h, i) => h || `Column ${i + 1}`);
  const rows = [];

  for (let i = 1; i < data.length; i++) {
    const row = data[i] || [];
    const obj = {};
    headers.forEach((header, colIndex) => {
      const value = row[colIndex];
      obj[header] = value !== undefined && value !== null && value !== '' ? String(value).trim() : '';
    });
    rows.push(obj);
  }

  return { headers, rows };
}

/** Normalize header key for matching (lowercase, no extra spaces) */
function normalizeKey(key) {
  return String(key ?? '')
    .toLowerCase()
    .replaceAll(/\s+/g, ' ')
    .trim();
}

/** Map of normalized header names to catalogue field names */
const HEADER_TO_FIELD = {
  title: 'title',
  'title (arabic)': 'titleAr',
  'title(arabic)': 'titleAr',
  titlear: 'titleAr',
  'title ar': 'titleAr',
  description: 'description',
  'description (arabic)': 'descriptionAr',
  'description(arabic)': 'descriptionAr',
  descriptionar: 'descriptionAr',
  'description ar': 'descriptionAr',
  'cover image': 'coverImage',
  'cover image url': 'coverImage',
  'image': 'coverImage',
  'media url': 'coverImage',
  'media type': 'mediaType',
  'display order': 'displayOrder',
  'order': 'displayOrder',
  active: 'isActive',
  'is active': 'isActive',
};

/**
 * Map parsed Excel rows to catalogue item payloads using header names.
 * @param {Record<string, unknown>[]} rows - Rows from parseExcelFile
 * @param {string[]} headers - Headers from parseExcelFile
 * @returns {{ payloads: Record<string, unknown>[], columnMap: Record<string, string> }}
 */
export function mapRowsToCatalogue(rows, headers) {
  const columnMap = {};
  headers.forEach((header) => {
    const norm = normalizeKey(header);
    if (HEADER_TO_FIELD[norm] !== undefined) {
      columnMap[header] = HEADER_TO_FIELD[norm];
    }
  });

  const payloads = rows.map((row) => {
    const item = {
      title: '',
      titleAr: '',
      description: '',
      descriptionAr: '',
      coverImage: '',
      mediaType: 'image',
      displayOrder: 0,
      isActive: true,
    };

    Object.entries(columnMap).forEach(([header, field]) => {
      const raw = row[header];
      let value = '';
      if (raw !== undefined && raw !== null) {
        if (typeof raw === 'string') value = raw.trim();
        else if (typeof raw === 'number') value = String(raw);
      }
      if (field === 'displayOrder') {
        const num = Number.parseInt(value, 10);
        item[field] = Number.isNaN(num) ? 0 : num;
      } else if (field === 'isActive') {
        const lower = value.toLowerCase();
        item[field] = lower === '1' || lower === 'true' || lower === 'yes' || lower === 'y' || lower === 'active';
      } else if (value !== '') {
        item[field] = value;
      }
    });

    return item;
  });

  return { payloads, columnMap };
}

/** Map of normalized header names to carousel slide field names */
const CAROUSEL_HEADER_TO_FIELD = {
  title: 'title',
  'title (arabic)': 'titleAr',
  'title(arabic)': 'titleAr',
  titlear: 'titleAr',
  'title ar': 'titleAr',
  'sub title': 'subTitle',
  subtitle: 'subTitle',
  'sub-title': 'subTitle',
  'sub title (arabic)': 'subTitleAr',
  subtitlear: 'subTitleAr',
  'sub-title (arabic)': 'subTitleAr',
  description: 'description',
  'description (arabic)': 'descriptionAr',
  'cover image': 'mediaUrl',
  'cover image url': 'mediaUrl',
  'media url': 'mediaUrl',
  image: 'mediaUrl',
  'media type': 'mediaType',
  'display order': 'displayOrder',
  order: 'displayOrder',
  active: 'isActive',
  'is active': 'isActive',
  'primary cta text': 'primaryCtaText',
  'primary button text': 'primaryCtaText',
  'primary cta text (arabic)': 'primaryCtaTextAr',
  'primary cta link': 'primaryCtaLink',
  'primary button link': 'primaryCtaLink',
  'secondary cta text': 'secondaryCtaText',
  'secondary button text': 'secondaryCtaText',
  'secondary cta text (arabic)': 'secondaryCtaTextAr',
  'secondary cta link': 'secondaryCtaLink',
  'secondary button link': 'secondaryCtaLink',
};

/**
 * Map parsed Excel rows to carousel slide payloads using header names.
 * @param {Record<string, unknown>[]} rows - Rows from parseExcelFile
 * @param {string[]} headers - Headers from parseExcelFile
 * @returns {{ payloads: Record<string, unknown>[], columnMap: Record<string, string> }}
 */
export function mapRowsToCarousel(rows, headers) {
  const columnMap = {};
  headers.forEach((header) => {
    const norm = normalizeKey(header);
    if (CAROUSEL_HEADER_TO_FIELD[norm] !== undefined) {
      columnMap[header] = CAROUSEL_HEADER_TO_FIELD[norm];
    }
  });

  const payloads = rows.map((row) => {
    const item = {
      title: '',
      titleAr: '',
      subTitle: '',
      subTitleAr: '',
      description: '',
      descriptionAr: '',
      primaryCtaText: '',
      primaryCtaTextAr: '',
      primaryCtaLink: '',
      secondaryCtaText: '',
      secondaryCtaTextAr: '',
      secondaryCtaLink: '',
      mediaType: 'image',
      mediaUrl: '',
      displayOrder: 0,
      isActive: true,
    };

    Object.entries(columnMap).forEach(([header, field]) => {
      const raw = row[header];
      let value = '';
      if (raw !== undefined && raw !== null) {
        if (typeof raw === 'string') value = raw.trim();
        else if (typeof raw === 'number') value = String(raw);
      }
      if (field === 'displayOrder') {
        const num = Number.parseInt(value, 10);
        item[field] = Number.isNaN(num) ? 0 : num;
      } else if (field === 'isActive') {
        const lower = value.toLowerCase();
        item[field] = lower === '1' || lower === 'true' || lower === 'yes' || lower === 'y' || lower === 'active';
      } else if (value !== '') {
        item[field] = value;
      }
    });

    return item;
  });

  return { payloads, columnMap };
}

/** Map of normalized header names to product field names */
const PRODUCT_HEADER_TO_FIELD = {
  'product name': 'name',
  productname: 'name',
  name: 'name',
  sku: 'sku',
  price: 'price',
  discount: 'discount',
  catalogue: 'catalogueTitle',
  'catalogue title': 'catalogueTitle',
  cataloguetitle: 'catalogueTitle',
  catalog: 'catalogueTitle',
  category: 'catalogueTitle',
  brand: 'brand',
  tagline: 'tagline',
  description: 'description',
  status: 'status',
  specifications: 'specificationsRaw',
  specs: 'specificationsRaw',
  'feature details': 'featureDetailsRaw',
  'feature details raw': 'featureDetailsRaw',
  featuredetails: 'featureDetailsRaw',
  'feature images': 'featureDetailsRaw',
  'feature images url': 'featureDetailsRaw',
};

/**
 * Map parsed Excel rows to product payloads. Catalogue uses TITLE – resolve to ID via resolveCatalogueIdByTitle.
 * @param {Record<string, unknown>[]} rows - Rows from parseExcelFile
 * @param {string[]} headers - Headers from parseExcelFile
 * @returns {{ payloads: Record<string, unknown>[], columnMap: Record<string, string> }}
 */
export function mapRowsToProducts(rows, headers) {
  const columnMap = {};
  headers.forEach((header) => {
    const norm = normalizeKey(header);
    if (PRODUCT_HEADER_TO_FIELD[norm] !== undefined) {
      columnMap[header] = PRODUCT_HEADER_TO_FIELD[norm];
    }
  });

  const payloads = rows.map((row, idx) => {
    const item = {
      name: '',
      sku: '',
      price: 0,
      discount: 0,
      catalogueTitle: '',
      brand: '',
      tagline: '',
      description: '',
      status: 'DRAFT',
      specificationsRaw: '',
      featureDetailsRaw: '',
      _sourceRow: idx + 2,
    };

    Object.entries(columnMap).forEach(([header, field]) => {
      const raw = row[header];
      let value = '';
      if (raw !== undefined && raw !== null) {
        if (typeof raw === 'string') value = raw.trim();
        else if (typeof raw === 'number') value = String(raw);
      }
      if (field === 'price' || field === 'discount') {
        const cleaned = String(value).replaceAll(/[^0-9.-]/g, '');
        const num = Number.parseFloat(cleaned);
        item[field] = Number.isNaN(num) ? 0 : num;
      } else if (field === 'status' && value !== '') {
        const upper = String(value).toUpperCase();
        item[field] = upper === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
      } else if (value !== '') {
        item[field] = value;
      }
    });

    item.specifications = parseSpecifications(item.specificationsRaw);
    item.featureDetails = parseFeatureDetails(item.featureDetailsRaw);

    return item;
  });

  return { payloads, columnMap };
}

/**
 * Parse specifications string: "Label:Value|Label2:Value2" → [{ label, value, order }]
 * @param {string} raw
 * @returns {{ label: string, value: string, order: number }[]}
 */
function parseSpecifications(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const pairs = String(raw)
    .split(/[|,;]/)
    .map((s) => s.trim())
    .filter(Boolean);
  return pairs
    .map((pair, i) => {
      const idx = pair.indexOf(':');
      if (idx < 0) return null;
      const label = pair.slice(0, idx).trim();
      const value = pair.slice(idx + 1).trim();
      return label && value ? { label, value, order: i } : null;
    })
    .filter(Boolean);
}

/**
 * Parse feature details. Formats:
 * - "url1|url2" → imageOnly blocks
 * - "Title||Description||ImageURL" (single block) → imageText
 * - "Title||Desc||URL|||Title2||Desc2||URL2" (||| separates blocks) → imageText blocks
 * @param {string} raw
 * @returns {{ mode: string, title: string|null, description: string|null, image: string, order: number }[]}
 */
function parseFeatureDetails(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const str = String(raw).trim();
  if (!str) return [];

  if (str.includes('|||')) {
    const blocks = str.split('|||').map((s) => s.trim()).filter(Boolean);
    return blocks
      .map((block, order) => {
        const parts = block.split('||').map((p) => p.trim());
        const [title, description, image] = parts;
        if (image) {
          return {
            mode: title && description ? 'imageText' : 'imageOnly',
            title: title && description ? title : null,
            description: title && description ? description : null,
            image,
            order,
          };
        }
        return null;
      })
      .filter(Boolean);
  }

  if (str.includes('||')) {
    const parts = str.split('||').map((p) => p.trim());
    const [title, description, image] = parts;
    if (image) {
      return [{
        mode: title && description ? 'imageText' : 'imageOnly',
        title: title && description ? title : null,
        description: title && description ? description : null,
        image,
        order: 0,
      }];
    }
  }

  const urls = str.split(/[|,]/).map((s) => s.trim()).filter(Boolean);
  return urls.map((image, order) => ({
    mode: 'imageOnly',
    title: null,
    description: null,
    image,
    order,
  }));
}

/**
 * Resolve catalogue title to catalogueId. Matches case-insensitively.
 * @param {{ id: string, title: string }[]} catalogues
 * @param {string} catalogueTitle
 * @returns {string|null}
 */
export function resolveCatalogueIdByTitle(catalogues, catalogueTitle) {
  if (!catalogueTitle || !Array.isArray(catalogues)) return null;
  const normalized = String(catalogueTitle).trim().toLowerCase();
  if (!normalized) return null;
  const cat = catalogues.find((c) => (c.title || '').trim().toLowerCase() === normalized);
  return cat ? cat.id : null;
}
