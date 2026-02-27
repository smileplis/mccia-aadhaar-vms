/**
 * Sanitizes input for safe inclusion in XML.
 * Replaces <, >, &, ", and ' with their XML entity equivalents.
 * @param {string} str - The input string to sanitize.
 * @returns {string} The sanitized string.
 */
function sanitizeForXML(str) {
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

module.exports = {
  sanitizeForXML
};
