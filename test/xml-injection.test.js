const assert = require('node:assert');
const test = require('node:test');
const http = require('http');

// Set a unique port for testing
process.env.PORT = 3001;
// Suppress console logs during test
// const originalLog = console.log;
// console.log = () => {};

const { server } = require('../server');

test('XML Injection Vulnerability in /api/callback', async (t) => {
  // Wait for server to be ready
  await new Promise(resolve => setTimeout(resolve, 1000));

  const maliciousPayload = {
    txn: '</TxnID><Injected>Malicious</Injected><TxnID>',
    // Missing credential to trigger error response
  };

  const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/callback',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    res.on('end', () => {
      console.log('Response:', data);

      // Check if the injected XML is present in the response
      const injectionSuccess = data.includes('<Injected>Malicious</Injected>');
      const injectionSanitized = data.includes('&lt;Injected&gt;Malicious&lt;/Injected&gt;');

      if (injectionSuccess) {
        console.error('VULNERABILITY DETECTED: XML Injection successful');
        process.exit(1);
      } else if (injectionSanitized) {
        console.log('SUCCESS: XML Injection prevented (sanitized)');
        server.close(); // Close server on success
        process.exit(0);
      } else {
        console.error('UNEXPECTED: Injection not found but not sanitized either?');
        console.log('Response:', data);
        // It might be that the txnId was treated differently or error message changed
        server.close();
        process.exit(1);
      }
    });
  });

  req.write(JSON.stringify(maliciousPayload));
  req.end();
});
