/**
 * Sanitizes input for safe inclusion in XML.
 * Escapes special XML characters: <, >, &, ', "
 *
 * @param {string} str - The string to sanitize
 * @returns {string} The sanitized string
 */
function escapeXML(str) {
    if (typeof str !== 'string') {
        return str;
    }
    return str.replace(/[<>&'"]/g, (char) => {
        switch (char) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '\'': return '&apos;';
            case '"': return '&quot;';
            default: return char;
        }
    });
}

module.exports = { escapeXML };
