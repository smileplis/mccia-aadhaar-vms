const test = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set a unique port for testing
process.env.PORT = '3001';

// Import the server (this will start it)
const { server } = require('../server');

test('XML Injection Vulnerability Check', async (t) => {
  const maliciousTxnId = '<script>alert(1)</script>';
  const maliciousBody = JSON.stringify({
    TxnID: maliciousTxnId,
    Credential: 'test'
  });

  await t.test('Should reflect sanitized XML in response', async () => {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: 'localhost',
        port: 3001,
        path: '/api/callback',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(maliciousBody)
        }
      };

      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          console.log('Response:', data);

          if (data.includes('&lt;script&gt;alert(1)&lt;/script&gt;')) {
             console.log('Sanitization confirmed');
             assert.ok(true, 'Sanitization confirmed');
          } else if (data.includes('<TxnID><script>alert(1)</script></TxnID>')) {
             console.log('Vulnerability confirmed: Raw XML injected');
             assert.fail('Vulnerability still present');
          } else {
             console.log('Unexpected response content');
             assert.fail('Unexpected response content');
          }
          resolve();
        });
      });

      req.on('error', (e) => {
        reject(e);
      });

      req.write(maliciousBody);
      req.end();
    });
  });

  // Cleanup
  server.close();
});
