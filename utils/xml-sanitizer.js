/**
 * XML Sanitizer Utility
 * Prevents XML Injection by escaping special characters.
 */

/**
 * Escapes XML special characters in a string.
 * @param {string} unsafe - The string to sanitize.
 * @returns {string} The sanitized string.
 */
function escapeXml(unsafe) {
    if (typeof unsafe !== 'string') {
        if (unsafe === null || unsafe === undefined) return '';
        return String(unsafe);
    }

    return unsafe.replace(/[<>&'"]/g, function (c) {
        switch (c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '\'': return '&apos;';
            case '"': return '&quot;';
        }
    });
}

module.exports = {
    escapeXml
};
