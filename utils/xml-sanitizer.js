/**
 * XML Sanitizer Utility
 * Escapes XML special characters to prevent XML injection
 */

/**
 * Sanitizes a string for safe inclusion in XML
 * @param {string} str - The string to sanitize
 * @returns {string} The sanitized string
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
