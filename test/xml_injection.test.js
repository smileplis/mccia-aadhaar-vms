const { test, after, describe } = require('node:test');
const assert = require('node:assert');

// Set a unique port for testing
process.env.PORT = '3456';
process.env.NODE_ENV = 'test';

// Import the server (this starts it on port 3456)
const { server } = require('../server');

describe('XML Injection Vulnerability', () => {
    after(() => {
        server.close();
    });

    test('should escape XML special characters in txnId', async () => {
        const maliciousTxnId = '123<script>alert(1)</script>';
        // We use a payload that triggers the "Session not found" response, which reflects the txnId
        const payload = {
            txn: maliciousTxnId,
            credential: 'dummy-credential'
        };

        try {
            const response = await fetch('http://localhost:3456/api/callback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const text = await response.text();
            console.log('Response body:', text);

            const vulnerable = `123<script>alert(1)</script>`;
            const expected = `123&lt;script&gt;alert(1)&lt;/script&gt;`;

            // Check if the response contains the vulnerable (unescaped) string
            if (text.includes(vulnerable)) {
                assert.fail('Vulnerability detected: XML special characters were not escaped.');
            }

            // Check if the response contains the expected (escaped) string
            if (!text.includes(expected)) {
                assert.fail('Input was not properly escaped.');
            }

        } catch (error) {
            // Rethrow assertion errors, handle fetch errors
            if (error.code === 'ERR_ASSERTION') {
                throw error;
            }
            throw new Error(`Test failed with error: ${error.message}`);
        }
    });
});
