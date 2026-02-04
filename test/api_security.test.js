const { test, describe, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set a unique port for testing
process.env.PORT = '3001';
// Ensure we don't accidentally use production keys
process.env.GEMINI_API_KEY = '';

// Import server (this starts the server)
const { server } = require('../server');

// Helper to make HTTP requests
function makeRequest(options, body) {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body: data }));
        });

        req.on('error', reject);
        if (body) {
            req.write(body);
        }
        req.end();
    });
}

describe('API Security Tests', () => {
    after(() => {
        // Clean up server after tests
        server.close();
        // Also need to unref the interval in routes/api.js if possible,
        // but we can't easily access it. Force exit might be needed if it hangs.
        // However, node --test usually handles it if we close the server.
        // If not, we might need to expose the cleanup function.
    });

    test('XML Injection Vulnerability in /api/callback', async () => {
        const payload = JSON.stringify({
            TxnID: '<Injected>Tag</Injected>',
            credential: 'some-fake-credential'
        });

        const options = {
            hostname: 'localhost',
            port: 3001,
            path: '/api/callback',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': payload.length
            }
        };

        const response = await makeRequest(options, payload);

        console.log('Response Status:', response.statusCode);
        console.log('Response Body:', response.body);

        // We expect a 404 because session won't be found, but we care about the reflected txnId
        assert.strictEqual(response.statusCode, 404);

        // VULNERABILITY CHECK:
        // If vulnerable, the body will contain the raw tags: <TxnID><Injected>Tag</Injected></TxnID>
        // We want to assert that it is SANITIZED.

        // This assertion should FAIL if vulnerable.
        const isSanitized = !response.body.includes('<Injected>Tag</Injected>');

        if (!isSanitized) {
            console.error('VULNERABILITY DETECTED: Response contains raw injected XML tags.');
        }

        assert.ok(isSanitized, 'Response contains raw injected XML tags - Potential XML Injection!');

        // Also check if it's correctly escaped
        const isEscaped = response.body.includes('&lt;Injected&gt;Tag&lt;/Injected&gt;');
        if (isSanitized) {
             assert.ok(isEscaped, 'Response was not correctly escaped');
        }
    });
});
