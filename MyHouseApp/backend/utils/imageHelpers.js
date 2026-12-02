import path from 'path';

/**
 * Safely parse a DB image column value (JSON string, array, or single URL string)
 * into an array of non-empty trimmed strings.
 */
export const parseImageList = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed)
          ? parsed.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean)
          : [];
      } catch (_) {
        return [];
      }
    }
    return [trimmed];
  }
  return [];
};

/**
 * Normalize a stored image reference into a publicly reachable URL.
 * Full http(s) URLs (such as Cloudinary secure URLs) are returned as-is.
 * Local device file:// URIs are rejected; legacy local filenames fall back to /uploads/<category>/.
 */
export const normalizeImageUrl = (url, req, category = 'general') => {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || /^file:/i.test(trimmed)) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const host = req?.get?.('host');
  const protocol = req?.protocol || 'http';
  if (!host) return null;

  if (trimmed.startsWith('/uploads/')) {
    return `${protocol}://${host}${trimmed}`;
  }
  const basename = path.basename(trimmed);
  if (!basename) return null;
  return `${protocol}://${host}/uploads/${category}/${basename}`;
};

/**
 * Collect, normalize, and deduplicate image URLs from one or more raw DB values.
 */
export const collectNormalizedImages = (rawValues, req, category) => {
  const seen = new Set();
  const result = [];
  for (const raw of rawValues) {
    for (const entry of parseImageList(raw)) {
      const normalized = normalizeImageUrl(entry, req, category);
      if (normalized && !seen.has(normalized)) {
        seen.add(normalized);
        result.push(normalized);
      }
    }
  }
  return result;
};
