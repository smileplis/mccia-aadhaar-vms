const assert = require('node:assert');
const test = require('node:test');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { verifySDJWT } = require('../utils/sd-jwt-verifier');

test('SD-JWT Signature Verification', async (t) => {
  // Generate key pair
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  // Create a valid JWT
  const payload = { sub: 'user123', name: 'John Doe', _sd: [] };
  const token = jwt.sign(payload, privateKey, { algorithm: 'RS256' });
  const sdJwt = `${token}~`;

  await t.test('verifies valid signature with correct public key', () => {
    const result = verifySDJWT(sdJwt, publicKey);
    assert.strictEqual(result.signatureValid, true, 'Signature should be valid');
    assert.strictEqual(result.valid, true, 'Result should be valid');
  });

  await t.test('fails verification with wrong public key', () => {
    const { publicKey: wrongPublicKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });

    const result = verifySDJWT(sdJwt, wrongPublicKey);
    assert.strictEqual(result.signatureValid, false, 'Signature should be invalid with wrong key');
  });

  await t.test('skips verification when public key is null (current vulnerable behavior)', () => {
    const result = verifySDJWT(sdJwt, null);
    assert.strictEqual(result.signatureValid, null, 'Signature verification should be skipped (null)');
  });
});
