const test = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set a specific port for testing to avoid conflicts
process.env.PORT = '3003';

// Import server (this starts it)
const { server, io } = require('../server');

function makeRequest(postData) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: process.env.PORT,
            path: '/api/callback',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData),
            },
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        });

        req.on('error', reject);
        req.write(postData);
        req.end();
    });
}

test('Security: XML Injection Prevention', async (t) => {

    // Cleanup after tests
    t.after(() => {
        server.close();
        io.close();
    });

    await t.test('should escape special characters in txnId', async () => {
        const maliciousTxnId = '</TxnID><script>alert("XSS")</script><TxnID>';
        const postData = JSON.stringify({
            txn: maliciousTxnId,
            // Missing credential triggers the error response where txnId is reflected
        });

        const { statusCode, body } = await makeRequest(postData);

        assert.strictEqual(statusCode, 400);

        // Check that the injected tags are escaped
        const expectedEscaped = '&lt;/TxnID&gt;&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;&lt;TxnID&gt;';
        assert.ok(body.includes(expectedEscaped), 'Response should contain escaped XML characters');

        // Check that raw tags are NOT present
        assert.ok(!body.includes('<script>'), 'Response should not contain raw script tags');
        assert.ok(body.includes('<TxnID>'), 'Response should contain the outer TxnID tag');
    });
});
