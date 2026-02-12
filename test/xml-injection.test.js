const { test } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

// Set a unique port for testing
process.env.PORT = '3001';

// Import server (this will start the server on 3001)
const { server } = require('../server.js');

test('XML Injection Vulnerability Reproduction', async (t) => {
  const payload = JSON.stringify({ txn: '<script>alert(1)</script>' });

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

  const response = await new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
    });

    req.on('error', reject);
    req.write(payload);
    req.end();
  });

  // Clean up server after test
  await new Promise(resolve => server.close(resolve));

  // Verify the fix: The script tag should be escaped
  // We expect 400 because 'credential' is missing in our payload, but 'txnId' is present
  assert.strictEqual(response.statusCode, 400);

  // This assertion confirms the fix.
  // We expect the script tag to be escaped.
  if (response.body.includes('&lt;script&gt;alert(1)&lt;/script&gt;')) {
      console.log('Fix verified: Script tag is escaped.');
  } else {
      console.log('Response body:', response.body);
      throw new Error('Fix NOT verified: Script tag is not properly escaped.');
  }

  assert.strictEqual(response.body.includes('<script>'), false, 'Response should NOT contain raw script tag');
});
