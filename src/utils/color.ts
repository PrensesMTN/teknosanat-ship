/**
 * Parses a hex color string (e.g. '#0284c7' or '0x0284c7') or numeric color into a Three.js numeric hex color.
 */
export function parseHexColor(color: string | number | undefined | null, fallback = 0x06b6d4): number {
  if (typeof color === 'number' && Number.isFinite(color)) {
    return color;
  }
  if (typeof color === 'string') {
    const cleaned = color.trim().replace(/^#/, '').replace(/^0x/i, '');
    if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
      return parseInt(cleaned, 16);
    }
    if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
      const expanded = cleaned
        .split('')
        .map((c) => c + c)
        .join('');
      return parseInt(expanded, 16);
    }
  }
  return fallback;
}

/**
 * Formats a hex string or numeric color into a normalized '#rrggbb' string.
 */
export function formatHexColor(color: string | number | undefined | null, fallback = '#06b6d4'): string {
  if (typeof color === 'string') {
    const cleaned = color.trim().replace(/^#/, '').replace(/^0x/i, '');
    if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
      return `#${cleaned.toLowerCase()}`;
    }
    if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
      const expanded = cleaned
        .split('')
        .map((c) => c + c)
        .join('');
      return `#${expanded.toLowerCase()}`;
    }
  }
  if (typeof color === 'number' && Number.isFinite(color)) {
    return `#${color.toString(16).padStart(6, '0')}`;
  }
  return fallback;
}
