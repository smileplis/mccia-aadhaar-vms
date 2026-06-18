## 2025-02-28 - [CRITICAL] SD-JWT Signature Verification Bypass
**Vulnerability:** The application was skipping the critical SD-JWT signature verification step by implicitly or explicitly passing `null` for the UIDAI public key in `verifySDJWT`, leading to an authentication bypass.
**Learning:** Utilities that provide "developer friendly" defaults like skipping signature verification when no key is provided can easily leak into production. Always explicitly require dependencies like public keys in production.
**Prevention:** Remove default parameters that bypass security checks in core utilities. Ensure environment variables like `UIDAI_PUBLIC_KEY` are mandatory at startup, and always enforce that `signatureValid === true` before trusting the payload.
