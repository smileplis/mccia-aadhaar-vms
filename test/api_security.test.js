const { test, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');

// Set port for test
process.env.PORT = 3001;
// Suppress logs in test output
const originalConsoleLog = console.log;
const originalConsoleError = console.error;
console.log = () => {};
console.error = () => {};

const { server } = require('../server');

test('POST /api/callback prevents XML injection', (t, done) => {
  const postData = JSON.stringify({
    txn: "123</TxnID><Injected>Tag</Injected><TxnID>123",
    credential: "test"
  });

  const req = http.request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/callback',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  }, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      // Restore console
      console.log = originalConsoleLog;
      console.error = originalConsoleError;

      try {
        assert.strictEqual(res.statusCode, 404);
        // Check that the injected tag is escaped
        assert.ok(data.includes('&lt;Injected&gt;Tag&lt;/Injected&gt;'), 'Output should contain escaped tags');
        // Check that the raw injected tag is NOT present
        assert.doesNotMatch(data, /<Injected>Tag<\/Injected>/, 'Output should not contain raw injected tags');
        done();
      } catch (err) {
        done(err);
      }
    });
  });

  req.on('error', (e) => {
    console.log = originalConsoleLog;
    console.error = originalConsoleError;
    done(e);
  });

  req.write(postData);
  req.end();
});

after(() => {
  server.close();
});
