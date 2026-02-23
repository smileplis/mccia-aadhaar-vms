
const { test } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { server } = require('../server');

const PORT = process.env.PORT || 3000;

test('XML Injection Vulnerability Check', async (t) => {
  // Wait a bit for server to be ready
  await new Promise(resolve => setTimeout(resolve, 500));

  const maliciousTxnId = '</TxnID><Injected>Tag</Injected><TxnID>';
  const payload = JSON.stringify({
    txn: maliciousTxnId,
  });

  try {
      const responseBody = await new Promise((resolve, reject) => {
          const req = http.request({
            hostname: 'localhost',
            port: PORT,
            path: '/api/callback',
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Content-Length': payload.length
            }
          }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve(data));
          });

          req.on('error', reject);
          req.write(payload);
          req.end();
      });

      // Assertions
      assert.doesNotMatch(responseBody, /<Injected>Tag<\/Injected>/, 'Response should not contain injected XML tags');
      assert.match(responseBody, /&lt;Injected&gt;Tag&lt;\/Injected&gt;/, 'Response should contain sanitized input');
  } finally {
      // Cleanup
      server.close();
      // Also need to close open handles like setInterval in routes/api.js?
      // server.js sets up socket.io which might keep process alive?
      // routes/api.js has a setInterval.
  }
});
