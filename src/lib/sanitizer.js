import DOMPurify from 'dompurify';

/**
 * Sanitizes HTML content to prevent XSS attacks
 * @param {string} dirty - The potentially unsafe HTML string
 * @param {object} config - Optional DOMPurify configuration
 * @returns {string} - Sanitized HTML string
 */
export function sanitizeHtml(dirty, config = {}) {
  if (typeof window === 'undefined') {
    // Server-side: return as-is (will be sanitized client-side)
    return dirty;
  }

  const defaultConfig = {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'u', 's', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'a', 'img', 'table',
      'thead', 'tbody', 'tr', 'th', 'td', 'div', 'span'
    ],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class', 'id', 'target', 'rel'],
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
  };

  return DOMPurify.sanitize(dirty, { ...defaultConfig, ...config });
}

/**
 * Sanitizes user input text (removes all HTML)
 * @param {string} dirty - The potentially unsafe text
 * @returns {string} - Plain text without HTML tags
 */
export function sanitizeText(dirty) {
  if (typeof window === 'undefined') {
    return dirty;
  }

  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  });
}

/**
 * Sanitizes URL to prevent javascript: and data: protocols
 * @param {string} url - The URL to sanitize
 * @returns {string} - Safe URL or empty string if unsafe
 */
export function sanitizeUrl(url) {
  if (!url) return '';

  const trimmed = url.trim().toLowerCase();

  // Block dangerous protocols
  if (
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('vbscript:')
  ) {
    return '';
  }

  return url;
}

export default {
  sanitizeHtml,
  sanitizeText,
  sanitizeUrl,
};
