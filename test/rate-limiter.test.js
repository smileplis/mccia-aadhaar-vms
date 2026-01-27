const { test } = require('node:test');
const assert = require('node:assert');
const rateLimit = require('../utils/rate-limiter');

test('Rate Limiter', async (t) => {

    await t.test('allows requests within limit', (t) => {
        const limiter = rateLimit({ windowMs: 1000, max: 2 });
        const req = { ip: '1.2.3.4', headers: {}, connection: {} };
        const res = { status: () => res, json: () => {} };
        let nextCalled = false;
        const next = () => { nextCalled = true; };

        limiter(req, res, next);
        assert.strictEqual(nextCalled, true, 'First request should pass');

        nextCalled = false;
        limiter(req, res, next);
        assert.strictEqual(nextCalled, true, 'Second request should pass');
    });

    await t.test('blocks requests exceeding limit', (t) => {
        const limiter = rateLimit({ windowMs: 1000, max: 2 });
        const req = { ip: '5.6.7.8', headers: {}, connection: {} };
        let nextCalled = false;
        const next = () => { nextCalled = true; };

        let responseStatus = 0;
        let responseBody = {};
        const res = {
            status: (code) => { responseStatus = code; return res; },
            json: (body) => { responseBody = body; }
        };

        limiter(req, res, next); // 1
        limiter(req, res, next); // 2

        nextCalled = false;
        limiter(req, res, next); // 3 (Blocked)

        assert.strictEqual(nextCalled, false, 'Third request should be blocked');
        assert.strictEqual(responseStatus, 429, 'Status should be 429');
        assert.ok(responseBody.error, 'Should return error message');
    });

    await t.test('resets limit after window', async (t) => {
        const limiter = rateLimit({ windowMs: 100, max: 1 }); // Short window
        const req = { ip: '9.9.9.9', headers: {}, connection: {} };
        let nextCalled = false;
        const next = () => { nextCalled = true; };

        const res = { status: () => res, json: () => {} };

        limiter(req, res, next); // 1
        assert.strictEqual(nextCalled, true);

        // Wait for window to expire
        await new Promise(resolve => setTimeout(resolve, 150));

        nextCalled = false;
        limiter(req, res, next); // Should pass again
        assert.strictEqual(nextCalled, true, 'Request should pass after window expires');
    });
});
