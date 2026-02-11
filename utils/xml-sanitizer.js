/**
 * XML Sanitizer Utility
 * Prevents XML injection attacks by escaping special characters.
 */

/**
 * Escapes XML special characters in a string.
 * @param {string} unsafe - The string to sanitize.
 * @returns {string} The sanitized string.
 */
function escapeXML(unsafe) {
    if (unsafe === null || unsafe === undefined) return '';
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

module.exports = { escapeXML };
