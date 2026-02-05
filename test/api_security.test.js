
const { test, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set a unique port for testing to avoid conflicts
process.env.PORT = 3003;
const { server, app } = require('../server');

// Ensure server closes after tests
after(() => {
  server.close();
  // Also need to unref the interval in routes/api.js to let the process exit?
  // routes/api.js has: setInterval(() => { ... }, 5 * 60 * 1000);
  // This interval is running and will keep the process alive!
  // We can't easily access the interval timer from here.
  // We might need to force exit or use --test-force-exit if available?
  // Or we can rely on the fact that `server.close()` stops the HTTP server,
  // but the interval in routes/api.js is global in that module.
  //
  // Ideally, routes/api.js should export a cleanup function or unref the interval.
  // For now, I will just let it run, and the test runner might complain or hang.
  // I can use `process.exit(0)` in the after hook if needed, but that's ugly.
  // Let's see if it hangs.
});

test('POST /api/callback should sanitize reflected input in XML', (t, done) => {
    // Wait a bit to ensure server is listening
    setTimeout(() => {
        const maliciousTxnId = '<script>alert("XSS")</script>';
        const payload = JSON.stringify({
            TxnID: maliciousTxnId,
            Credential: 'some-cred'
        });

        const req = http.request({
            hostname: 'localhost',
            port: 3003,
            path: '/api/callback',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
            }
        }, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    // It should return 404 because session is not found
                    assert.strictEqual(res.statusCode, 404);

                    // Should be XML
                    assert.match(res.headers['content-type'], /application\/xml/);

                    // Check that the malicious input is NOT present in its raw form
                    assert.strictEqual(data.includes(maliciousTxnId), false, 'Response contains raw malicious input!');

                    // Check that it IS present in sanitized form
                    // Note: " is &quot; in my sanitizer
                    const expected = '&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;';
                    assert.strictEqual(data.includes(expected), true, `Response does not contain sanitized input. Body: ${data}`);

                    done();
                } catch (err) {
                    done(err);
                }
            });
        });

        req.write(payload);
        req.end();
    }, 500);
});
