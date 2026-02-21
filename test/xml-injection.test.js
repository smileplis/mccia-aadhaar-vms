const assert = require('node:assert');
const test = require('node:test');
const http = require('http');

// We need to set a different port to avoid conflicts if the app is already running
process.env.PORT = 3001;
const { server } = require('../server');

test('XML Injection Vulnerability via JSON input', async (t) => {
  const maliciousTxnId = "123</TxnID><Injected>Malicious</Injected><TxnID>";
  const payload = JSON.stringify({
    txn: maliciousTxnId,
    credential: "some-credential"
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
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => resolve(data));
      });

      req.on('error', reject);
      req.write(payload);
      req.end();
    });

    // Verify that the injected tag is NOT present as an actual tag
    const hasInjection = responseBody.includes('<Injected>Malicious</Injected>');

    // It should be sanitized to &lt;Injected&gt;Malicious&lt;/Injected&gt;
    // Note: The surrounding text "123</TxnID>..." will also be sanitized
    // Input: 123</TxnID><Injected>Malicious</Injected><TxnID>
    // Output: 123&lt;/TxnID&gt;&lt;Injected&gt;Malicious&lt;/Injected&gt;&lt;TxnID&gt;

    const expectedSanitized = "123&lt;/TxnID&gt;&lt;Injected&gt;Malicious&lt;/Injected&gt;&lt;TxnID&gt;";
    const sanitizedInjection = responseBody.includes(expectedSanitized);

    assert.strictEqual(hasInjection, false, 'Vulnerability Fixed: Response should NOT contain injected XML tag');
    assert.strictEqual(sanitizedInjection, true, 'Response should contain sanitized content');

    console.log('Test passed: XML Injection vulnerability fixed.');
  } catch (err) {
    console.error('Test failed:', err);
    process.exit(1);
  } finally {
    server.close(() => {
        process.exit(0);
    });
  }
});
