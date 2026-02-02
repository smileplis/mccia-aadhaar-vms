/**
 * XML Sanitizer Utility
 * Provides functions to sanitize input for use in XML documents.
 */

/**
 * Escapes special characters in a string for use in XML.
 * @param {string} unsafe - The string to escape.
 * @returns {string} The escaped string.
 */
function escapeXML(unsafe) {
    if (unsafe === null || unsafe === undefined) {
        return '';
    }
    return String(unsafe).replace(/[<>&'"]/g, (c) => {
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
    escapeXML
};
