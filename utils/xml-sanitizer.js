/**
 * Simple XML sanitizer to prevent injection attacks
 * Escapes <, >, &, ", '
 *
 * @param {string} str - Input string
 * @returns {string} Sanitized string
 */
function sanitizeXML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

module.exports = { sanitizeXML };
