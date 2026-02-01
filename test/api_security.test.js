
process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set a random port for testing
process.env.PORT = 0;

const { server } = require('../server');

test('Security: XML Injection in /api/callback', async (t) => {
  if (!server.listening) {
    await new Promise(resolve => server.once('listening', resolve));
  }

  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;

  const maliciousTxnId = '<script>alert("XSS")</script>';
  // Note: API expects TxnID or txn, not txnId
  const payload = JSON.stringify({
    TxnID: maliciousTxnId,
    credential: 'dummy-credential'
  });

  const response = await new Promise((resolve, reject) => {
    const req = http.request(`${baseUrl}/api/callback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, body: data, headers: res.headers }));
    });

    req.on('error', reject);
    req.write(payload);
    req.end();
  });

  assert.strictEqual(response.statusCode, 404);
  assert.match(response.headers['content-type'], /application\/xml/);

  const isVulnerable = response.body.includes(maliciousTxnId);
  const isSanitized = response.body.includes('&lt;script&gt;');

  // Clean up server
  server.close();
  // Close any socket.io or other connections if exposed
  if (server.closeAllConnections) server.closeAllConnections();

  if (isVulnerable) {
    throw new Error('Test Failed: Response is vulnerable to XSS');
  }

  if (!isSanitized) {
     throw new Error('Test Failed: Response does not appear to be sanitized correctly');
  }
});
