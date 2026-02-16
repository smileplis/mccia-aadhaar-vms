/**
 * XML Sanitization Utility
 * Escapes special characters in a string for use in XML content.
 *
 * @param {string} str - The string to sanitize.
 * @returns {string} The sanitized string.
 */
function sanitizeXML(str) {
  if (typeof str !== 'string') {
    return str;
  }
  return str.replace(/[<>&"']/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '"': return '&quot;';
      case "'": return '&apos;';
      default: return c;
    }
  });
}

module.exports = { sanitizeXML };
