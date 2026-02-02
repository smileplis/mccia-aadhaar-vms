const { test, describe, after, before } = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set a test port to avoid conflicts
process.env.PORT = '3001';

// Import server (this starts it)
const { server, io } = require('../server');

describe('Security: XML Injection', () => {

  after(() => {
    // Cleanup
    server.close();
    io.close();
  });

  test('should escape XML characters in reflected input', async () => {
    const payload = JSON.stringify({
      txn: "123</TxnID><InjectedTag>Success</InjectedTag><TxnID>123",
      credential: "dummy"
    });

    const options = {
      hostname: 'localhost',
      port: 3001,
      path: '/api/callback',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    };

    const responseBody = await new Promise((resolve, reject) => {
      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve(data));
      });
      req.on('error', reject);
      req.write(payload);
      req.end();
    });

    // Check that special characters are escaped
    assert.ok(!responseBody.includes('<InjectedTag>'), 'Response should not contain raw injected tag');
    assert.ok(responseBody.includes('&lt;InjectedTag&gt;'), 'Response should contain escaped tag');

    // Check that we still get the error message or structure we expect
    assert.ok(responseBody.includes('<ResponseCode>'), 'Response should be valid XML structure');
  });
});
