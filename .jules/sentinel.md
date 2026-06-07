## 2024-06-07 - [CRITICAL] SD-JWT Authentication Bypass due to Fail-Open Signature Verification

**Vulnerability:** A critical authentication bypass existed where SD-JWT credentials from the Aadhaar app were blindly accepted without signature verification. The `verifySDJWT` function in `utils/sd-jwt-verifier.js` defaults to allowing a `null` public key, explicitly setting `signatureValid = null`. Both `/api/callback` implementations (`routes/api.js` and `api/callback.js`) were either passing `null` or omitting the key entirely, bypassing the cryptographic check.

**Learning:** This is a classic example of "fail-open" defaults in security utilities. The utility function prioritized development convenience (allowing `null` keys) over secure defaults. The callers, lacking explicit checks for `signatureValid !== true`, inherently trusted the payload as long as it parsed successfully (`valid === true` only checked if claims existed). An attacker could easily forge SD-JWTs to authenticate as any user.

**Prevention:**
1. Always enforce "fail-closed" defaults in cryptographic or authentication utilities.
2. When utility functions return detailed validation objects, explicitly verify the *positive assertion* of security properties (e.g., `signatureValid === true`) rather than merely relying on a general `valid` boolean which may be masking skipped checks.
3. Authentication endpoints must explicitly use and require the necessary secrets/keys.
