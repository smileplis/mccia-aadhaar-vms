
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const { app, server } = require('../server');

test('XML Injection Vulnerability Check', async (t) => {
  // Ensure server is listening
  if (!server.listening) {
    await new Promise((resolve) => {
      server.listen(0, resolve);
    });
  }
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;

  await t.test('should be vulnerable to XML injection via JSON txnId', async () => {
    const maliciousTxnId = '123</TxnID><Injected>Data</Injected><TxnID>456';

    const response = await fetch(`${baseUrl}/api/callback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        txn: maliciousTxnId,
        credential: 'some-credential'
      })
    });

    const text = await response.text();

    // If vulnerable, the response will contain the raw injected tags
    // We expect the sanitized version to NOT contain the raw tags
    // But for this reproduction test, we assert that it IS vulnerable (contains raw tags)

    // Check if the injection succeeded (i.e., we see the closing tag we injected)
    // The response structure is <TxnID>${txnId}</TxnID>
    // So if we inject "123</TxnID>", we expect to see <TxnID>123</TxnID>...

    assert.strictEqual(response.status, 404); // Session not found

    // Check for the presence of the injected raw XML
    // It should NOT contain the raw injected XML payload
    assert.ok(!text.includes('123</TxnID><Injected>Data</Injected><TxnID>456'), 'Response should NOT contain the raw injected XML payload');

    // It should contain the escaped version
    assert.ok(text.includes('123&lt;/TxnID&gt;&lt;Injected&gt;Data&lt;/Injected&gt;&lt;TxnID&gt;456'), 'Response should contain the escaped XML payload');
  });

  server.close();
});
