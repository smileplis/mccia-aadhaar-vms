/**
 * XML Sanitization Utility
 * Prevents XML Injection by escaping special characters.
 */

/**
 * Escapes special characters for XML content.
 * @param {string|number|any} input - The input to escape.
 * @returns {string} The escaped string.
 */
function escapeXml(input) {
    if (input === null || input === undefined) return '';
    const str = String(input);
    return str.replace(/[<>&'"]/g, (c) => {
        switch (c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '\'': return '&apos;';
            case '"': return '&quot;';
            default: return c;
        }
    });
}

module.exports = { escapeXml };
