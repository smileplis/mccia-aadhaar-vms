/**
 * XML Sanitization Utility
 *
 * Prevents XML injection by escaping special characters in strings.
 */

/**
 * Escapes special XML characters in a string.
 * @param {string} str - The string to escape.
 * @returns {string} - The escaped string.
 */
function escapeXML(str) {
    if (!str) return '';
    return str.replace(/[<>&"']/g, function (c) {
        switch (c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '"': return '&quot;';
            case '\'': return '&apos;';
        }
    });
}

module.exports = {
    escapeXML
};
