/**
 * XML Sanitizer Utility
 * Escapes XML special characters to prevent XML injection
 *
 * @param {string} unsafe - The unsafe string to escape
 * @returns {string} The escaped string
 */
function escapeXml(unsafe) {
    if (unsafe === null || unsafe === undefined) return '';
    return unsafe.toString()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

module.exports = { escapeXml };
