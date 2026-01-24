const { test, after, describe, before } = require('node:test');
const assert = require('node:assert');

// Set port to avoid conflicts if needed, though default 3000 is likely fine in sandbox
process.env.PORT = 3001;
const PORT = 3001;
const BASE_URL = `http://localhost:${PORT}`;

// Import app/server (this starts the server)
const { server } = require('../server');

describe('API Tests', () => {

    after(() => {
        server.close();
    });

    test('POST /api/start-checkin with valid data', async () => {
        const response = await fetch(`${BASE_URL}/api/start-checkin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                branchId: 'senapati-bapat-road',
                hostId: 'emp001',
                companyName: 'Test Corp',
                purpose: 'Meeting with HOD'
            })
        });

        const data = await response.json();

        assert.strictEqual(response.status, 200);
        assert.ok(data.success);
        assert.ok(data.txnId);
        assert.strictEqual(data.context.hostName, 'Abhishek Awate');
    });

    test('POST /api/start-checkin with invalid hostId', async () => {
        const response = await fetch(`${BASE_URL}/api/start-checkin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                branchId: 'senapati-bapat-road',
                hostId: 'invalid-emp',
                companyName: 'Test Corp',
                purpose: 'Meeting with HOD'
            })
        });

        const data = await response.json();

        assert.strictEqual(response.status, 404);
        assert.strictEqual(data.error, 'Branch or host not found');
    });

    test('POST /api/manual-checkin with valid data', async () => {
        const response = await fetch(`${BASE_URL}/api/manual-checkin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Manual Visitor',
                branchId: 'senapati-bapat-road',
                hostId: 'emp002'
            })
        });

        const data = await response.json();
        assert.strictEqual(response.status, 200);
        assert.ok(data.success);
        assert.strictEqual(data.visitor.hostName, 'Aniruddha Brahma');
    });
});
