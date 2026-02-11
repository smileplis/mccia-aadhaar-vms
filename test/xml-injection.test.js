const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

// Set a test port
process.env.PORT = '3001';

// Import the server (this starts it)
const { server, io } = require('../server');

test('XML Injection Vulnerability Fix', async (t) => {
  const maliciousTxnId = '<script>alert("XSS")</script>';
  const expectedSafeTxnId = '&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;';

  const payload = JSON.stringify({
    txn: maliciousTxnId,
    credential: 'some-credential'
  });

  const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/callback',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': payload.length
    }
  };

  try {
    const responseBody = await new Promise((resolve, reject) => {
      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => resolve(data));
      });

      req.on('error', reject);
      req.write(payload);
      req.end();
    });

    // Verify that the response does NOT contain the raw malicious string
    assert.strictEqual(responseBody.includes(maliciousTxnId), false, 'Response should not contain raw malicious XML');

    // Verify that the response DOES contain the escaped string
    assert.strictEqual(responseBody.includes(expectedSafeTxnId), true, 'Response should contain escaped XML');

  } catch (err) {
    console.error('Test failed:', err);
    throw err;
  } finally {
    // Ensure server closes
    io.close();
    server.close();
  }
});
