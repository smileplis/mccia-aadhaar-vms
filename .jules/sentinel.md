## 2025-02-26 - [CRITICAL] SD-JWT Signature Verification Bypass
**Vulnerability:** The application skipped cryptographic signature validation for incoming SD-JWTs because `verifySDJWT(credential, null)` was hardcoded in `routes/api.js` and `api/callback.js` did not provide a public key. This allowed anyone to forge verifiable credentials and bypass authentication.
**Learning:** Defaulting security parameters to `null` or "skip validation" for development can easily leak into production. Cryptographic functions should fail securely by default if key material is missing.
**Prevention:** Always require and enforce the presence of cryptographic keys. Use strict assertions on environment variables before performing security-critical operations, rather than falling back to an unverified state.

## 2025-02-26 - [CRITICAL] Authentication Bypass via Default Parameter
**Vulnerability:** In `routes/api.js`, the `/api/callback` endpoint calls `verifySDJWT(credential, null)`. The `null` public key skips signature verification in `utils/sd-jwt-verifier.js`, allowing forged Aadhaar verifiable credentials.
**Learning:** Default parameter usage for bypassing verification checks in utility functions is dangerous.
**Prevention:** Remove the default `null` public key parameter. Throw an error if public key is not provided during verification.

## 2025-02-26 - [CRITICAL] Mock Endpoint Exposed in Production
**Vulnerability:** The `/api/mock-callback` endpoint in `routes/api.js` was accessible in all environments, allowing unauthenticated attackers to bypass Aadhaar verification by simulating a successful callback with arbitrary visitor data.
**Learning:** Development and testing endpoints must be strictly isolated from production environments to prevent authentication bypass and unauthorized data manipulation.
**Prevention:** Always gate mock and testing endpoints behind environment checks (e.g., `process.env.NODE_ENV === 'development'`) or remove them entirely from production builds.
