/**
 * Utility to sanitize XML inputs to prevent XML injection
 *
 * @param {string} input - The input string to sanitize
 * @returns {string} The sanitized string
 */
function sanitizeXml(input) {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

module.exports = { sanitizeXml };
