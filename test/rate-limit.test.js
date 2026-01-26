const { test, describe, after } = require('node:test');
const assert = require('node:assert');

// Set a different port for testing to avoid conflicts
process.env.PORT = '3001';

// We need to require server.js to start the server
// Note: This starts the server as a side effect
const { server } = require('../server');

const BASE_URL = 'http://localhost:3001/api';

describe('Rate Limiting Security', () => {
  after(() => {
    server.close();
  });

  test('should limit requests to sensitive endpoints', async (t) => {
    // Wait a bit for server to start
    await new Promise(resolve => setTimeout(resolve, 1000));

    const iterations = 15; // Limit is 10, so 15 should trigger it
    const results = [];

    console.log('Sending requests...');
    for (let i = 0; i < iterations; i++) {
        const res = await fetch(`${BASE_URL}/start-checkin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ }) // Empty body
        });
        results.push(res.status);
    }

    const rateLimitedRequests = results.filter(status => status === 429);

    console.log('Status codes received:', results);

    // We expect at least one 429 response if rate limiting is active
    assert.ok(rateLimitedRequests.length > 0, 'Vulnerability found: No rate limiting detected! Expected 429 responses.');
  });
});
