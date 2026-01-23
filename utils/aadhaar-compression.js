/**
 * Aadhaar QR Code Compression Utility
 * Implements UIDAI Verifiable Credential Intent Specification Section 5.2
 * 
 * Compression Pipeline:
 * 1. Sign JWT with RS256
 * 2. Convert to ISO-8859-1 bytes
 * 3. Append 0xFF delimiter
 * 4. Gzip compress
 * 5. Convert to BigInt (Big Endian)
 * 6. Return Base-10 string
 */

const jwt = require('jsonwebtoken');
const pako = require('pako');
const { v4: uuidv4 } = require('uuid');

/**
 * Build the 64-bit scope bitmask string
 * MSB is leftmost bit. Bits are 1-indexed from left.
 * 
 * Bit positions (1-indexed from left):
 * 5: residentImage
 * 6: residentName
 * 37: mobile
 * 
 * @param {Object} requestedFields - Object with field names to include
 * @returns {string} 64-character binary string
 */
function buildScopeBitmask(requestedFields = { residentImage: true, residentName: true, mobile: true }) {
  // Initialize 64-bit string with all zeros
  const bits = new Array(64).fill('0');
  
  // Bit mapping (1-indexed, MSB is bit 1 on left)
  const bitPositions = {
    credentialIssuingDate: 1,
    enrolmentDate: 2,
    enrolmentNumber: 3,
    isNRI: 4,
    residentImage: 5,
    residentName: 6,
    localResidentName: 7,
    ageAbove18: 8,
    ageAbove50: 9,
    ageAbove60: 10,
    ageAbove75: 11,
    dob: 12,
    gender: 13,
    careOf: 14,
    localCareOf: 15,
    building: 16,
    localBuilding: 17,
    locality: 18,
    localLocality: 19,
    street: 20,
    localStreet: 21,
    landmark: 22,
    localLandmark: 23,
    vtc: 24,
    localVtc: 25,
    subDistrict: 26,
    localSubDistrict: 27,
    district: 28,
    localDistrict: 29,
    state: 30,
    localState: 31,
    poName: 32,
    localPoName: 33,
    pincode: 34,
    lastVerificationDate: 35,
    lastVerificationMode: 36,
    mobile: 37,
    email: 38
  };
  
  // Set requested bits to 1
  for (const [field, requested] of Object.entries(requestedFields)) {
    if (requested && bitPositions[field]) {
      // Convert 1-indexed to 0-indexed array position
      bits[bitPositions[field] - 1] = '1';
    }
  }
  
  return bits.join('');
}

/**
 * Build the JWT payload for Aadhaar VC Intent
 * 
 * @param {string} txnId - Unique transaction ID
 * @param {string} callbackUrl - Callback URL for SD-JWT response
 * @param {string} domain - Audience domain
 * @param {Object} options - Additional options
 * @returns {Object} JWT payload
 */
function buildPayload(txnId, callbackUrl, domain, options = {}) {
  const now = Math.floor(Date.now() / 1000);
  const expirySeconds = options.expirySeconds || 300;
  
  const scope = options.scope || buildScopeBitmask({
    residentImage: true,
    residentName: true,
    mobile: true
  });
  
  return {
    txn: txnId,
    i: 'credential',
    lang: options.lang || '23', // English
    sc: scope,
    pop: 1, // Proof of Presence required
    ch: 'qr', // Channel: QR code
    m: '1', // Online authentication
    ac: options.auaCode || process.env.AUA_CODE || '1a2f',
    sa: options.saCode || process.env.SA_CODE || '00b1',
    cb: callbackUrl,
    aud: domain,
    iss: options.issuer || process.env.JWT_ISSUER || 'https://myaadhaarstage.uidai.gov.in/v1/esignet',
    exp: now + expirySeconds,
    iat: now,
    jti: uuidv4()
  };
}

/**
 * Convert string to ISO-8859-1 byte array
 * 
 * @param {string} str - Input string
 * @returns {Uint8Array} Byte array
 */
function stringToISO88591Bytes(str) {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xFF;
  }
  return bytes;
}

/**
 * Convert byte array to BigInt (Big Endian)
 * 
 * @param {Uint8Array} bytes - Input byte array
 * @returns {BigInt} Big integer representation
 */
function bytesToBigInt(bytes) {
  let result = BigInt(0);
  for (let i = 0; i < bytes.length; i++) {
    result = (result << BigInt(8)) | BigInt(bytes[i]);
  }
  return result;
}

/**
 * Generate the compressed QR payload following UIDAI spec Section 5.2
 * 
 * Pipeline:
 * 1. Sign JWT with RS256
 * 2. Convert to ISO-8859-1 bytes
 * 3. Append 0xFF delimiter
 * 4. Gzip compress
 * 5. Convert to BigInt (Big Endian)
 * 6. Return Base-10 string
 * 
 * @param {string} privateKey - RSA private key (PEM format)
 * @param {string} txnId - Unique transaction ID
 * @param {string} callbackUrl - Callback URL
 * @param {string} domain - Audience domain
 * @param {Object} options - Additional options
 * @returns {string} Base-10 encoded compressed payload
 */
function generateQRPayload(privateKey, txnId, callbackUrl, domain, options = {}) {
  // Step 1: Build and sign JWT
  const payload = buildPayload(txnId, callbackUrl, domain, options);
  const signedJwt = jwt.sign(payload, privateKey, { 
    algorithm: 'RS256',
    header: {
      alg: 'RS256',
      typ: 'JWT'
    }
  });
  
  // Step 2: Convert JWT string to ISO-8859-1 bytes
  const jwtBytes = stringToISO88591Bytes(signedJwt);
  
  // Step 3: Append delimiter byte (0xFF / 255)
  const withDelimiter = new Uint8Array(jwtBytes.length + 1);
  withDelimiter.set(jwtBytes);
  withDelimiter[jwtBytes.length] = 0xFF;
  
  // Step 4: Gzip compress
  const compressed = pako.gzip(withDelimiter);
  
  // Step 5: Convert compressed bytes to BigInt (Big Endian)
  const bigInt = bytesToBigInt(compressed);
  
  // Step 6: Convert to Base-10 string
  return bigInt.toString(10);
}

/**
 * Generate a new QR session
 * 
 * @param {string} privateKey - RSA private key
 * @param {string} callbackUrl - Callback URL
 * @param {string} domain - Audience domain
 * @param {Object} options - Additional options
 * @returns {Object} Session object with txnId and qrData
 */
function generateQRSession(privateKey, callbackUrl, domain, options = {}) {
  const txnId = uuidv4();
  const expirySeconds = options.expirySeconds || parseInt(process.env.JWT_EXPIRY_SECONDS) || 300;
  
  const qrData = generateQRPayload(privateKey, txnId, callbackUrl, domain, {
    ...options,
    expirySeconds
  });
  
  return {
    txnId,
    qrData,
    expiresAt: new Date(Date.now() + expirySeconds * 1000).toISOString(),
    createdAt: new Date().toISOString()
  };
}

module.exports = {
  buildScopeBitmask,
  buildPayload,
  stringToISO88591Bytes,
  bytesToBigInt,
  generateQRPayload,
  generateQRSession
};
