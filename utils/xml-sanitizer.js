/**
 * Sanitizes a string for use in XML.
 * Escapes special characters to prevent XML injection.
 *
 * @param {string} str The string to sanitize.
 * @returns {string} The sanitized string.
 */
function sanitizeXml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

module.exports = {
    sanitizeXml
};
