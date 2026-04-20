const { test } = require('node:test');
const assert = require('node:assert');
const { verifySDJWT } = require('../utils/sd-jwt-verifier');

test('verifySDJWT security', async (t) => {
    // A minimal dummy SD-JWT structure: header.payload.signature~disclosure
    // Header: {"alg":"RS256","typ":"JWT"}
    // Payload: {"sub":"1234567890","name":"John Doe","iat":1516239022}
    const dummyJwt = 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.signature';
    const dummySdJwt = `${dummyJwt}~WyJzYWx0IiwgImNsYWltIiwgInZhbHVlIl0`;

    await t.test('fails when public key is missing', () => {
        const result = verifySDJWT(dummySdJwt, null);

        // Should be invalid
        if (result.valid) {
            assert.fail('Verification should fail without public key');
        }

        assert.strictEqual(result.signatureValid, false);
        assert.ok(result.errors.some(e => e.includes('Missing public key')), 'Should report missing key error');
    });

    await t.test('fails when public key is undefined', () => {
        const result = verifySDJWT(dummySdJwt, undefined);

        if (result.valid) {
            assert.fail('Verification should fail without public key');
        }

        assert.strictEqual(result.signatureValid, false);
        assert.ok(result.errors.some(e => e.includes('Missing public key')), 'Should report missing key error');
    });

    await t.test('fails when signature is invalid', () => {
        // A properly formatted but wrong key
        const dummyKey = '-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA7+9...dummy...-----END PUBLIC KEY-----';

        const result = verifySDJWT(dummySdJwt, dummyKey);

        // Should be invalid
        if (result.valid) {
            assert.fail('Verification should fail with invalid signature');
        }

        assert.strictEqual(result.signatureValid, false);
        assert.ok(result.errors.includes('JWT signature verification failed'), 'Should report signature verification failure');
    });
});
