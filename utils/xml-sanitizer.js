/**
 * XML Sanitizer Utility
 * Escapes special characters to prevent XML injection
 *
 * @param {string} unsafe - The unsafe string to escape
 * @returns {string} The escaped XML string
 */
function escapeXml(unsafe) {
    if (typeof unsafe !== 'string') return unsafe;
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

module.exports = { escapeXml };
