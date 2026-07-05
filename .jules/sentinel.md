## 2026-03-30 - [CRITICAL] SD-JWT Signature Verification Bypass
**Vulnerability:** The application was not enforcing SD-JWT signature verification for Aadhaar credentials. The `verifySDJWT` function allowed bypassing signature checks if no public key was provided, and the endpoints were actively omitting the public key.
**Learning:** Security verification functions must default to secure states (deny-by-default). Optional public key parameters can lead to accidental or intentional bypasses of cryptographic validation, especially during transitions from testing to production.
**Prevention:** Make security credentials (like public keys) mandatory arguments for verification functions, or explicitly fail if they are missing. Avoid permissive fallback logic in production authentication code.
