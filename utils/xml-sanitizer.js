/**
 * XML Sanitizer Utility
 * Prevents XML injection by escaping special characters.
 */

/**
 * Escapes XML special characters in a string.
 * @param {string} str - The input string to sanitize.
 * @returns {string} The sanitized string safe for XML inclusion.
 */
function sanitizeXML(str) {
  if (typeof str !== 'string') {
    return String(str || '');
  }
  return str.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      case "'": return '&apos;';
      default: return char;
    }
  });
}

module.exports = { sanitizeXML };
