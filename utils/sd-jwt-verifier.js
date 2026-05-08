/**
 * SD-JWT Verifier Utility
 * Implements UIDAI Verifiable Credential Specification Section 10
 * 
 * SD-JWT Format: <signed-jwt>~<disclosure1>~<disclosure2>~...
 * 
 * Verification Pipeline:
 * 1. Split SD-JWT by '~' to get JWT and disclosures
 * 2. Verify JWT signature with UIDAI public key
 * 3. For each disclosure:
 *    - Hash the raw disclosure string (SHA-256)
 *    - Base64URL encode the hash
 *    - Check if hash exists in _sd array
 *    - If match, decode disclosure to get [salt, claimName, claimValue]
 * 4. Return verified claims
 */

const crypto = require('crypto');

/**
 * Base64URL encode a buffer (without padding)
 * 
 * @param {Buffer} buffer - Input buffer
 * @returns {string} Base64URL encoded string
 */
function base64UrlEncode(buffer) {
    return buffer
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
}

/**
 * Base64URL decode a string
 * 
 * @param {string} str - Base64URL encoded string
 * @returns {Buffer} Decoded buffer
 */
function base64UrlDecode(str) {
    // Add padding if needed
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) {
        str += '=';
    }
    return Buffer.from(str, 'base64');
}

/**
 * Compute SHA-256 hash of a string and return Base64URL encoded result
 * 
 * @param {string} str - Input string
 * @returns {string} Base64URL encoded SHA-256 hash
 */
function sha256Hash(str) {
    const hash = crypto.createHash('sha256');
    hash.update(str, 'utf8');
    return base64UrlEncode(hash.digest());
}

/**
 * Parse an SD-JWT into its components
 * 
 * @param {string} sdJwt - Complete SD-JWT string
 * @returns {Object} Parsed components { jwt, disclosures }
 */
function parseSDJWT(sdJwt) {
    const parts = sdJwt.split('~');
    const jwt = parts[0];
    const disclosures = parts.slice(1).filter(d => d.length > 0);

    return {
        jwt,
        disclosures
    };
}

/**
 * Decode a JWT without verification (for inspection)
 * 
 * @param {string} token - JWT string
 * @returns {Object} Decoded JWT { header, payload, signature }
 */
function decodeJWT(token) {
    const parts = token.split('.');
    if (parts.length !== 3) {
        throw new Error('Invalid JWT format');
    }

    const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8'));
    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8'));

    return {
        header,
        payload,
        signature: parts[2]
    };
}

/**
 * Verify JWT signature using public key
 * 
 * @param {string} token - JWT string
 * @param {string} publicKey - RSA public key (PEM format)
 * @returns {boolean} True if signature is valid
 */
function verifyJWTSignature(token, publicKey) {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) {
            return false;
        }

        const [headerB64, payloadB64, signatureB64] = parts;
        const signedContent = `${headerB64}.${payloadB64}`;
        const signature = base64UrlDecode(signatureB64);

        const verifier = crypto.createVerify('RSA-SHA256');
        verifier.update(signedContent);

        return verifier.verify(publicKey, signature);
    } catch (error) {
        console.error('Signature verification error:', error.message);
        return false;
    }
}

/**
 * Verify a disclosure against the _sd array
 * 
 * @param {string} disclosure - Raw disclosure string (Base64URL encoded)
 * @param {string[]} sdArray - Array of expected hashes from JWT payload
 * @returns {boolean} True if disclosure hash matches an entry in _sd
 */
function verifyDisclosureHash(disclosure, sdArray) {
    const hash = sha256Hash(disclosure);
    return sdArray.includes(hash);
}

/**
 * Decode a disclosure to extract its contents
 * 
 * @param {string} disclosure - Base64URL encoded disclosure
 * @returns {Object} Decoded disclosure { salt, claimName, claimValue }
 */
function decodeDisclosure(disclosure) {
    try {
        const decoded = base64UrlDecode(disclosure).toString('utf8');
        const parsed = JSON.parse(decoded);

        if (!Array.isArray(parsed) || parsed.length < 3) {
            throw new Error('Invalid disclosure format');
        }

        return {
            salt: parsed[0],
            claimName: parsed[1],
            claimValue: parsed[2]
        };
    } catch (error) {
        console.error('Disclosure decode error:', error.message);
        return null;
    }
}

/**
 * Verify and decode an SD-JWT
 * 
 * @param {string} sdJwt - Complete SD-JWT string
 * @param {string} publicKey - UIDAI public key (PEM format)
 * @returns {Object} Verification result with claims
 */
function verifySDJWT(sdJwt, publicKey) {
    const result = {
        valid: false,
        signatureValid: null,
        claims: {},
        disclosures: [],
        errors: []
    };

    // [SECURITY CONTEXT]
    // The publicKey is STRICTLY REQUIRED to prevent forged credentials and authentication bypass.
    // We cannot skip signature verification even in development, as it sets a dangerous precedent
    // and risks leaking bypasses into production.
    if (!publicKey) {
        result.errors.push('CRITICAL: publicKey is strictly required for SD-JWT signature verification');
        return result;
    }

    try {
        // Step 1: Parse SD-JWT
        const { jwt: jwtToken, disclosures } = parseSDJWT(sdJwt);

        if (!jwtToken) {
            result.errors.push('No JWT found in SD-JWT');
            return result;
        }

        // Step 2: Decode JWT
        const decoded = decodeJWT(jwtToken);
        result.jwtPayload = decoded.payload;
        result.jwtHeader = decoded.header;

        // Step 3: Verify signature
        result.signatureValid = verifyJWTSignature(jwtToken, publicKey);
        if (!result.signatureValid) {
            result.errors.push('JWT signature verification failed');
            return result;
        }

        // Step 4: Get _sd array from payload
        const sdArray = decoded.payload._sd || [];

        // Step 5: Verify and decode each disclosure
        for (const disclosure of disclosures) {
            const disclosureResult = {
                raw: disclosure,
                hashMatch: false,
                decoded: null
            };

            // Verify hash matches _sd array
            disclosureResult.hashMatch = verifyDisclosureHash(disclosure, sdArray);

            if (disclosureResult.hashMatch) {
                // Decode the disclosure
                disclosureResult.decoded = decodeDisclosure(disclosure);

                if (disclosureResult.decoded) {
                    // Add to claims
                    result.claims[disclosureResult.decoded.claimName] = disclosureResult.decoded.claimValue;
                }
            } else {
                result.errors.push(`Disclosure hash mismatch: ${disclosure.substring(0, 20)}...`);
            }

            result.disclosures.push(disclosureResult);
        }

        // Mark as valid if we have claims and no critical errors
        result.valid = Object.keys(result.claims).length > 0 || result.errors.length === 0;

    } catch (error) {
        result.errors.push(`Verification error: ${error.message}`);
    }

    return result;
}

/**
 * Extract specific fields from verified claims
 * 
 * @param {Object} claims - Verified claims object
 * @returns {Object} Extracted visitor data
 */
function extractVisitorData(claims) {
    return {
        name: claims.ResidentName || claims.residentName || null,
        localName: claims.LocalResidentName || claims.localResidentName || null,
        photo: claims.ResidentImage || claims.residentImage || null,
        mobile: claims.Mobile || claims.mobile || null,
        email: claims.Email || claims.email || null,
        enrolmentDate: claims.EnrolmentDate || claims.enrolmentDate || null,
        credentialIssuingDate: claims.CredentialIssuingDate || claims.credentialIssuingDate || null
    };
}

module.exports = {
    base64UrlEncode,
    base64UrlDecode,
    sha256Hash,
    parseSDJWT,
    decodeJWT,
    verifyJWTSignature,
    verifyDisclosureHash,
    decodeDisclosure,
    verifySDJWT,
    extractVisitorData
};
