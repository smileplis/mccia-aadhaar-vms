const { test, after, describe } = require('node:test');
const assert = require('node:assert');

// Set port to avoid conflicts
process.env.PORT = 3001;
const { server } = require('../server.js');
const BASE_URL = 'http://localhost:3001';

describe('Security Tests', () => {
  test('POST /api/callback should sanitize txnId in error response', async (t) => {
    const payload = { txn: '<script>alert(1)</script>' };

    const response = await fetch(`${BASE_URL}/api/callback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const text = await response.text();

    // We expect the response NOT to contain the raw script tag
    const hasRawScript = text.includes('<script>alert(1)</script>');

    assert.strictEqual(hasRawScript, false, 'Response contains raw XSS payload');
    assert.strictEqual(response.status, 400);
  });

  test('POST /api/callback should sanitize txnId in not found response', async (t) => {
    const safeTxn = 'nonexistent-session';
    const response = await fetch(`${BASE_URL}/api/callback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txn: safeTxn, credential: 'dummy' })
    });

    const text = await response.text();
    assert.ok(text.includes(safeTxn), 'Response should contain txnId');
    assert.strictEqual(response.status, 404);

    const maliciousTxn = '<img src=x onerror=alert(1)>';
    const response2 = await fetch(`${BASE_URL}/api/callback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txn: maliciousTxn, credential: 'dummy' })
    });

    const text2 = await response2.text();
    assert.strictEqual(text2.includes(maliciousTxn), false, 'Response contains raw XSS payload');
  });

  test('POST /api/callback should handle numeric txnId gracefully', async (t) => {
    const numericTxn = 123456;
    const response = await fetch(`${BASE_URL}/api/callback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txn: numericTxn, credential: 'dummy' })
    });

    const text = await response.text();
    // Should be "123456" in the response, not crash
    assert.ok(text.includes(String(numericTxn)), 'Response should contain numeric txnId');
    assert.strictEqual(response.status, 404);
  });
});

after(() => {
  server.close();
  // Force exit because of dangling intervals in the app
  setTimeout(() => process.exit(0), 100);
});
