const test = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set a unique port for testing
process.env.PORT = 3001;
process.env.GEMINI_API_KEY = "dummy"; // prevent warnings

const { server } = require('../server');

test('XML Injection Vulnerability in /api/callback', async (t) => {
  const maliciousTxnId = '123</TxnID><Injected>Malicious</Injected><TxnID>';

  const payload = JSON.stringify({
      txn: maliciousTxnId,
      credential: "some-cred"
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

  try {
      const responseBody = await new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => resolve(data));
        });

        req.on('error', reject);
        req.write(payload);
        req.end();
      });

      console.log('Response:', responseBody);

      // Verify Fix:
      // 1. The raw tag <Injected> should NOT be present.
      assert.strictEqual(responseBody.includes('<Injected>Malicious</Injected>'), false, 'Vulnerability STILL EXISTS: Raw tag found in response');

      // 2. The escaped tag &lt;Injected&gt; SHOULD be present.
      assert.strictEqual(responseBody.includes('&lt;Injected&gt;Malicious&lt;/Injected&gt;'), true, 'Sanitization FAILED: Escaped tag not found in response');

      console.log('Vulnerability FIXED: Input was sanitized.');

  } finally {
      server.close();
  }
});
