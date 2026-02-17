/**
 * Reusable utility for sanitizing strings for XML content.
 * Prevents XML injection attacks by escaping special characters.
 */

function sanitizeXML(str) {
  if (typeof str !== 'string') {
    return str;
  }

  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

module.exports = { sanitizeXML };
