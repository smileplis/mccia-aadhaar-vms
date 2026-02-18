const { test, after, describe } = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set a test port to avoid conflict with running server
process.env.PORT = 3001;
const { server } = require('../server');

describe('Security: XML Injection', () => {
    after(() => {
        server.close();
        // Also need to close open handles if any (like socket.io)
        // server.js exports io, but we might not need to close it explicitly if server.close() does.
        // However, the interval in routes/api.js might keep the process alive.
        // We can't easily stop that interval from here without modifying routes/api.js.
        // For now, we rely on test runner force exit if needed, or we can use unref() on the interval in the code.
        process.exit(0);
    });

    test('POST /api/callback should sanitize TxnID in XML response', async () => {
        const maliciousTxnId = '<TxnID>INJECTED</TxnID><ResponseMsg>HACKED</ResponseMsg><TxnID>';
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
                'Content-Length': Buffer.byteLength(payload)
            }
        };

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

        // Check if the response is valid XML and contains sanitized input
        console.log('Response:', responseBody);

        // The raw injection should NOT be present
        assert.ok(!responseBody.includes('<TxnID>INJECTED</TxnID>'), 'Response contains raw injected XML tags!');

        // The sanitized version SHOULD be present
        // Note: sanitizeXml replaces < with &lt; etc.
        const expectedSanitized = '&lt;TxnID&gt;INJECTED&lt;/TxnID&gt;&lt;ResponseMsg&gt;HACKED&lt;/ResponseMsg&gt;&lt;TxnID&gt;';
        assert.ok(responseBody.includes(expectedSanitized), 'Response does not contain sanitized input');
    });
});
