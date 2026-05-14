
const { test } = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const { verifySDJWT, base64UrlEncode } = require('../utils/sd-jwt-verifier');

// Generate test keys in memory
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
});

// Helper to create a signed JWT
function createSignedJWT(payload, privateKey) {
    const header = { alg: 'RS256', typ: 'JWT' };
    const headerB64 = base64UrlEncode(Buffer.from(JSON.stringify(header)));
    const payloadB64 = base64UrlEncode(Buffer.from(JSON.stringify(payload)));
    const content = `${headerB64}.${payloadB64}`;

    const sign = crypto.createSign('SHA256');
    sign.update(content);
    sign.end();
    const signatureB64 = base64UrlEncode(sign.sign(privateKey));

    return `${content}.${signatureB64}`;
}

test('SD-JWT Verifier', async (t) => {

    const payload = {
        sub: '1234567890',
        name: 'John Doe',
        _sd: []
    };

    const jwt = createSignedJWT(payload, privateKey);
    const sdJwt = `${jwt}~`;

    await t.test('should verify signature when correct public key is provided', () => {
        const result = verifySDJWT(sdJwt, publicKey);
        assert.strictEqual(result.signatureValid, true, 'Signature should be valid');
    });

    await t.test('should fail signature verification when wrong public key is provided', () => {
        const { publicKey: wrongPublicKey } = crypto.generateKeyPairSync('rsa', {
            modulusLength: 2048,
            publicKeyEncoding: { type: 'spki', format: 'pem' }
        });

        const result = verifySDJWT(sdJwt, wrongPublicKey);
        assert.strictEqual(result.signatureValid, false, 'Signature should be invalid');
        assert.strictEqual(result.valid, false, 'Result should be invalid');
    });

    await t.test('should skip signature verification when public key is null (INSECURE)', () => {
        const result = verifySDJWT(sdJwt, null);
        assert.strictEqual(result.signatureValid, null, 'Signature validation should be skipped (null)');
    });
});
