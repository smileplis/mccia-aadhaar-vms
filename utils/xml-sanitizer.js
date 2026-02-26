/**
 * XML Sanitizer Utility
 * Prevents XML injection by escaping special characters.
 */

/**
 * Sanitizes a string for safe inclusion in XML.
 * Escapes: <, >, &, ", '
 *
 * @param {string} str - The input string to sanitize.
 * @returns {string} The sanitized string.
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

module.exports = {
    sanitizeXML
};
