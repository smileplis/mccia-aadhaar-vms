const { test } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const { spawn } = require('child_process');

test('XML Injection Prevention', async (t) => {
  // Start server
  const server = spawn('node', ['server.js'], {
    env: { ...process.env, PORT: 3001 } // Use a different port
  });

  // Wait for server to start
  await new Promise((resolve) => setTimeout(resolve, 2000));

  await t.test('POST /api/callback should sanitize txnId in XML response', async () => {
    const postData = JSON.stringify({
      txn: '"><script>alert(1)</script>',
      credential: 'test-credential'
    });

    const options = {
      hostname: 'localhost',
      port: 3001,
      path: '/api/callback',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const responseBody = await new Promise((resolve, reject) => {
      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => resolve(data));
      });
      req.on('error', reject);
      req.write(postData);
      req.end();
    });

    assert.ok(responseBody.includes('&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;'), 'XML Special characters should be escaped');
    assert.ok(!responseBody.includes('<TxnID>"><script>alert(1)</script></TxnID>'), 'Raw XML injection should be prevented');
  });

  // cleanup
  server.kill();
});
