
const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');

// Set a different port for testing to avoid conflicts
process.env.PORT = '3003';

const { app, server, io } = require('../server');

test('XML Injection Prevention', async (t) => {

    // Register cleanup to run after this test suite
    t.after(() => {
        return new Promise((resolve) => {
            if (server.listening) {
                server.close(() => {
                    if (io) io.close();
                    resolve();
                });
            } else {
                if (io) io.close();
                resolve();
            }
        });
    });

    await t.test('should prevent XML injection in callback response', async () => {
        const payload = {
            txn: '123</TxnID><Injected>Data</Injected><TxnID>',
            credential: 'valid-credential'
        };

        const res = await request(app)
            .post('/api/callback')
            .send(payload)
            .set('Content-Type', 'application/json');

        // Should not contain raw injected tags
        assert.ok(!res.text.includes('<Injected>Data</Injected>'), 'VULNERABILITY DETECTED: Response contains raw injected XML tags');

        // Should contain escaped tags
        assert.ok(res.text.includes('&lt;Injected&gt;Data&lt;/Injected&gt;'), 'Response should contain sanitized tags');
    });
});
