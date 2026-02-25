const { test, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set port for this test file to avoid conflicts
process.env.PORT = 3002;

// Require server (starts listening automatically)
const { server, io } = require('../server');

// Ensure server is closed after tests
after(() => {
    io.close();
    server.close();
});

test('POST /api/callback prevents XML injection', async (t) => {
    // Wait a bit for server to start
    await new Promise(resolve => setTimeout(resolve, 500));

    const payload = JSON.stringify({
        txn: '123</TxnID><InjectedTag>Evil</InjectedTag><TxnID>',
        credential: 'valid-credential'
    });

    const responseBody = await new Promise((resolve, reject) => {
        const req = http.request({
            hostname: 'localhost',
            port: 3002,
            path: '/api/callback',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': payload.length
            }
        }, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => resolve(data));
        });

        req.on('error', reject);
        req.write(payload);
        req.end();
    });

    // Check that the injected tag is escaped
    assert.ok(responseBody.includes('&lt;InjectedTag&gt;Evil&lt;/InjectedTag&gt;'),
        'Response should contain escaped XML tags');

    // Check that it does NOT contain the raw injected tag
    assert.ok(!responseBody.includes('<InjectedTag>Evil</InjectedTag>'),
        'Response should NOT contain raw injected XML tags');
});

test('POST /api/callback handles numeric txnId gracefully', async (t) => {
    // Wait a bit
    await new Promise(resolve => setTimeout(resolve, 100));

    const payload = JSON.stringify({
        txn: 12345,
        credential: 'valid-credential'
    });

    const responseBody = await new Promise((resolve, reject) => {
        const req = http.request({
            hostname: 'localhost',
            port: 3002,
            path: '/api/callback',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': payload.length
            }
        }, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => resolve(data));
        });

        req.on('error', reject);
        req.write(payload);
        req.end();
    });

    // Check that numeric txnId is handled (converted to string and echoed)
    assert.ok(responseBody.includes('<TxnID>12345</TxnID>'),
        'Response should contain the numeric txnId');
});
