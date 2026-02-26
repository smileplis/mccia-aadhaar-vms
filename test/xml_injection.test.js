
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set a different port for testing to avoid conflicts
process.env.PORT = 3002; // Change port again to be safe

// Import the server (this starts it)
const { server, io } = require('../server'); // Destructure io too

test('XML Injection Vulnerability in /api/callback', async (t) => {
  // Wait for server to be ready
  await new Promise(resolve => setTimeout(resolve, 100));

  const maliciousTxnId = '<script>alert(1)</script>';
  const payload = JSON.stringify({
    txn: maliciousTxnId
    // missing credential
  });

  const options = {
    hostname: 'localhost',
    port: 3002,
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
          res.on('data', (chunk) => data += chunk);
          res.on('end', () => resolve(data));
        });

        req.on('error', reject);
        req.write(payload);
        req.end();
      });

      const isSafe = !responseBody.includes('<script>');

      if (!isSafe) {
          console.log('Vulnerability confirmed: Response contains <script> tag.');
          // Fail the test to demonstrate vulnerability
          assert.fail('Response contains unescaped script tags');
      } else {
          assert.ok(isSafe, 'Response is safe');
      }

  } finally {
      // Clean up
      io.close(); // Close socket.io
      server.close(); // Close http server
      server.closeAllConnections(); // Force close connections
  }
});
