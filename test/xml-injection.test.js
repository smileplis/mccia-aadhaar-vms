const { describe, it, after } = require('node:test');
const assert = require('node:assert');

// Set a random port for testing to avoid conflicts
const PORT = Math.floor(Math.random() * 10000) + 10000;
process.env.PORT = PORT;
// We need to set this before requiring server.js
process.env.NODE_ENV = 'test';

// Import the server (this starts it)
const { server } = require('../server');

describe('XML Injection Vulnerability', () => {
  const baseUrl = `http://localhost:${PORT}`;

  after(() => {
    server.close();
  });

  it('should sanitize txnId in XML response when session is not found', async () => {
    const maliciousTxnId = 'test<Injected>Tag</Injected>';
    const payload = {
      txn: maliciousTxnId,
      credential: 'dummy-credential'
    };

    const response = await fetch(`${baseUrl}/api/callback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    // We expect 404 because the session doesn't exist
    assert.strictEqual(response.status, 404);

    const text = await response.text();
    console.log('Response body:', text);

    // The response should NOT contain the raw injected tag
    assert.ok(!text.includes('<Injected>Tag</Injected>'), 'Response contains raw injected XML');

    // The response SHOULD contain the sanitized version
    // Note: The sanitization converts < to &lt; and > to &gt;
    assert.ok(text.includes('test&lt;Injected&gt;Tag&lt;/Injected&gt;'), 'Response does not contain sanitized XML');
  });

  it('should sanitize txnId in XML response when request format is invalid (missing credential)', async () => {
    const maliciousTxnId = 'test<Injected>Tag</Injected>';
    const payload = {
      txn: maliciousTxnId
      // missing credential
    };

    const response = await fetch(`${baseUrl}/api/callback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    // We expect 400 because credential is missing
    assert.strictEqual(response.status, 400);

    const text = await response.text();
    console.log('Response body:', text);

    // The response should NOT contain the raw injected tag
    assert.ok(!text.includes('<Injected>Tag</Injected>'), 'Response contains raw injected XML');

    // The response SHOULD contain the sanitized version
    assert.ok(text.includes('test&lt;Injected&gt;Tag&lt;/Injected&gt;'), 'Response does not contain sanitized XML');
  });
});
