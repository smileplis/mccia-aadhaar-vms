## 2026-05-25 - [Sentinel] Fix Authentication Bypass in SD-JWT Verification
**Vulnerability:** The application was verifying SD-JWT credentials without providing a public key (passing `null` or omitting it), which effectively bypassed cryptographic signature validation.
**Learning:** The `verifySDJWT` utility in `utils/sd-jwt-verifier.js` allows a `null` publicKey to skip signature verification. Enforcement at the route handler level failed to explicitly pass the key and assert `signatureValid === true`.
**Prevention:** Always ensure cryptographic operations explicitly require and validate keys, and configure route handlers to reject payloads where signature validation is skipped or fails.
