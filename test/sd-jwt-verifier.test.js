const test = require('node:test');
const assert = require('node:assert');
const { verifySDJWT } = require('../utils/sd-jwt-verifier');

test('verifySDJWT requires publicKey', (t) => {
    // Generate a validly formatted mock JWT
    const header = Buffer.from('{"alg":"RS256"}').toString('base64url');
    const payload = Buffer.from('{"_sd":[]}').toString('base64url');
    const signature = Buffer.from('mock-sig').toString('base64url');
    const mockJwt = `${header}.${payload}.${signature}`;

    const result = verifySDJWT(mockJwt, null);
    assert.strictEqual(result.valid, false);
    assert.strictEqual(result.errors.includes('UIDAI public key is required for verification'), true);
});
