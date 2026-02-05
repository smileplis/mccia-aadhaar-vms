/**
 * XML Sanitizer Utility
 * Escapes special characters to prevent XML injection/XSS
 */

/**
 * Escapes XML special characters in a string.
 * @param {string} str - The input string to sanitize.
 * @returns {string} The sanitized string safe for XML embedding.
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
