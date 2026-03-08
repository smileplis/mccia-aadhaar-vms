/**
 * Utility for sanitizing XML content to prevent XML injection
 */

/**
 * Escapes special XML characters to prevent injection attacks
 * @param {string} unsafe - The unsafe string potentially containing XML characters
 * @returns {string} The sanitized, safe string
 */
function sanitizeXML(unsafe) {
    if (unsafe == null) return '';

    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

module.exports = {
    sanitizeXML
};
