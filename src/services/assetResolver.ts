const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i;

/**
 * Resolves relative asset paths against an optional CDN / Asset Base URL.
 * Rejects dangerous protocols (javascript:, vbscript:, data:text/html, data:image/svg+xml, protocol-relative //)
 * and strips '..' path traversal segments.
 */
export function resolveAssetUrl(assetPath: string | undefined | null, assetBaseUrl?: string): string {
  if (!assetPath) return '';
  const trimmed = assetPath.trim();
  if (!trimmed) return '';

  // Reject dangerous or protocol-relative schemes
  if (/^(javascript|vbscript|file):/i.test(trimmed) || trimmed.startsWith('//')) {
    return '';
  }

  if (/^data:/i.test(trimmed)) {
    return SAFE_DATA_IMAGE_RE.test(trimmed) ? trimmed : '';
  }

  if (/^(https?:|blob:)/i.test(trimmed)) {
    return trimmed;
  }

  const cleanSegments = trimmed
    .replace(/^\.\//, '')
    .replace(/^\/+/, '')
    .split('/')
    .filter((seg) => seg && seg !== '.' && seg !== '..');

  if (cleanSegments.length === 0) return '';
  const cleanPath = cleanSegments.join('/');

  const rawBase = assetBaseUrl?.trim().replace(/\/+$/, '');
  if (rawBase && /^https?:\/\//i.test(rawBase)) {
    return `${rawBase}/${cleanPath}`;
  }

  return `./${cleanPath}`;
}
