/**
 * XML Sanitization Utility
 *
 * Provides functions to escape XML special characters to prevent XML injection.
 */

/**
 * Escapes XML special characters in a string.
 *
 * @param {string|number} unsafe - The unsafe string or number to escape.
 * @returns {string} The escaped string.
 */
function escapeXml(unsafe) {
    if (unsafe === null || unsafe === undefined) {
        return '';
    }
    return unsafe.toString()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

module.exports = { escapeXml };
