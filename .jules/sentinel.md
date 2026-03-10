## 2024-05-24 - [CRITICAL] Authentication Bypass via Unverified SD-JWT Signatures
**Vulnerability:** The application was extracting and trusting claims from Aadhaar SD-JWTs without verifying the cryptographic signature. Specifically, `verifySDJWT()` was called with `null` or undefined for the public key parameter in both `routes/api.js` and `api/callback.js`. This allowed attackers to craft completely fake SD-JWTs (e.g. with forged names/photos) that the system would treat as valid verified Aadhaar credentials.
**Learning:** Development-mode shortcuts (like bypassing signature verification for easier testing) were accidentally left in production pathways. The `verifySDJWT` utility was designed to be permissive when no key was provided, rather than strictly enforcing a secure-by-default posture.
**Prevention:**
1. Always enforce signature verification on identity assertions.
2. Ensure cryptographic utilities are secure-by-default and fail closed when keys are missing.
3. Keep test code paths strictly separated from production entrypoints.