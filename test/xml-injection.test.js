const { test, after, describe, it } = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set port to a specific test port
process.env.PORT = '3030';
// Disable external services
process.env.CALLBACK_URL = 'http://localhost:3030/api/callback';

// Import server (this starts it)
const { server } = require('../server');

describe('XML Injection Vulnerability', () => {
  after(() => {
    server.close();
  });

  it('should sanitize TxnID in XML response', async () => {
    const maliciousTxnId = 'test<Injected>Tag</Injected>';

    const responseBody = await new Promise((resolve, reject) => {
      const req = http.request({
        hostname: 'localhost',
        port: 3030,
        path: '/api/callback',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      }, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => resolve(data));
      });

      req.on('error', reject);
      req.write(JSON.stringify({
        txn: maliciousTxnId,
        credential: 'some-credential'
      }));
      req.end();
    });

    console.log('Response Body:', responseBody);

    // Check for injection
    // If vulnerable: <TxnID>test<Injected>Tag</Injected></TxnID>
    // If fixed: <TxnID>test&lt;Injected&gt;Tag&lt;/Injected&gt;</TxnID>

    // We expect the sanitized version.
    // If the code is currently vulnerable, this assertion will FAIL.
    assert.ok(responseBody.includes('test&lt;Injected&gt;Tag&lt;/Injected&gt;'),
      'Response should contain sanitized TxnID');

    assert.ok(!responseBody.includes('<Injected>'),
      'Response should NOT contain raw injected tags');
  });
});
