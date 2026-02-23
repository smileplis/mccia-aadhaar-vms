/**
 * Sanitizes a string for safe inclusion in XML.
 * Escapes <, >, &, ", and ' to prevent XML injection.
 *
 * @param {string} str - The string to sanitize
 * @returns {string} - The sanitized string
 */
function sanitizeXML(str) {
    if (!str) return '';
    if (typeof str !== 'string') {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

module.exports = { sanitizeXML };
