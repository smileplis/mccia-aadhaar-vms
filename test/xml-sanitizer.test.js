const { test } = require('node:test');
const assert = require('assert');
const { sanitizeXML } = require('../utils/xml-sanitizer');

test('sanitizeXML escapes special characters', () => {
    assert.strictEqual(sanitizeXML('<'), '&lt;');
    assert.strictEqual(sanitizeXML('>'), '&gt;');
    assert.strictEqual(sanitizeXML('&'), '&amp;');
    assert.strictEqual(sanitizeXML('"'), '&quot;');
    assert.strictEqual(sanitizeXML("'"), '&apos;');
});

test('sanitizeXML handles mixed strings', () => {
    const input = 'This is a <test> string with "special" & chars';
    const expected = 'This is a &lt;test&gt; string with &quot;special&quot; &amp; chars';
    assert.strictEqual(sanitizeXML(input), expected);
});

test('sanitizeXML handles empty input', () => {
    assert.strictEqual(sanitizeXML(''), '');
    assert.strictEqual(sanitizeXML(null), '');
    assert.strictEqual(sanitizeXML(undefined), '');
});

test('sanitizeXML handles XSS payloads', () => {
    const input = '<script>alert(1)</script>';
    const expected = '&lt;script&gt;alert(1)&lt;/script&gt;';
    assert.strictEqual(sanitizeXML(input), expected);
});
