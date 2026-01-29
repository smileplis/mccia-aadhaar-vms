const { test } = require('node:test');
const assert = require('node:assert');

process.env.PORT = '3001';
process.env.NODE_ENV = 'test';

// Require the server to start it
const { server } = require('../server');

test('XML Injection Vulnerability in /api/callback', async (t) => {
  const maliciousTxnId = '</TxnID><script>alert(1)</script><TxnID>';

  // The endpoint accepts JSON or XML or plain text. Let's use JSON for simplicity.
  const payload = {
    txn: maliciousTxnId,
    credential: 'some-credential' // Credential is required
  };

  // Give the server a moment to start if needed, though usually require is enough for listen to be called.
  await new Promise(resolve => setTimeout(resolve, 500));

  try {
    const response = await fetch('http://localhost:3001/api/callback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const text = await response.text();

    // Check for the injection
    // The vulnerable code does: <TxnID>${txnId}</TxnID>
    // Injected: <TxnID></TxnID><script>alert(1)</script><TxnID></TxnID>

    // We expect the injection to be prevented (fixed)
    assert.ok(!text.includes('<script>alert(1)</script>'), 'Vulnerability Fixed: Script tag NOT found in response');
    assert.ok(text.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), 'Input should be escaped');

  } finally {
    // Ensure server is closed
    server.close();

    // Also need to close the socket.io instance if it keeps the process alive
    // But server.close() should handle the http server.
    // Socket.io attaches to the http server.
    // We might need to force exit or unref.
  }
});
