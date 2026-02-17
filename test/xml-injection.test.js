const { test, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set random port to avoid conflicts
process.env.PORT = Math.floor(Math.random() * 10000 + 10000).toString();

// Import server (this starts it)
const { server } = require('../server');

test('XML Injection Vulnerability Check', async (t) => {
  const PORT = process.env.PORT;
  const maliciousTxnId = 'test<Injected>Tag</Injected>';

  // Helper to make request
  const makeRequest = (body) => {
    return new Promise((resolve, reject) => {
      const req = http.request({
        hostname: 'localhost',
        port: PORT,
        path: '/api/callback',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
      });

      req.on('error', reject);
      req.write(JSON.stringify(body));
      req.end();
    });
  };

  await t.test('POST /api/callback with malicious txnId should return sanitized XML', async () => {
    const response = await makeRequest({
      txn: maliciousTxnId,
      credential: 'dummy-credential'
    });

    // The endpoint returns 404 because session is not found, but it still returns XML with the TxnID
    assert.strictEqual(response.statusCode, 404);

    const body = response.body;
    console.log('Response Body:', body);

    // Check that the response contains the TxnID we sent
    assert.ok(body.includes('TxnID'), 'Response should contain TxnID tag');

    // SECURITY CHECK:
    // Should NOT contain raw <Injected> tag (which means it was interpreted as XML)
    assert.ok(!body.includes('<Injected>'), 'Response contains injected XML tag! Vulnerability confirmed.');

    // Should contain sanitized version
    assert.ok(body.includes('&lt;Injected&gt;'), 'Response does not contain escaped characters.');
  });
});

after(() => {
  server.close();
  // Force exit to cleanup open handles (like the setInterval in routes/api.js)
  setTimeout(() => process.exit(0), 100);
});
