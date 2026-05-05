
## 2024-05-18 - [CRITICAL] Authentication Bypass via Missing SD-JWT Signature Verification
**Vulnerability:** The application was skipping signature verification on SD-JWT credentials by passing `null` or omitting the `publicKey` parameter when calling `verifySDJWT`. This allowed any syntactically valid JWT to be accepted as a valid Aadhaar credential, completely bypassing authentication.
**Learning:** Functions that perform security checks often provide "skip" or "development" options (like defaulting to `null` for a public key). If these aren't strictly enforced or if production code forgets to pass the required arguments, it leads to catastrophic security failures.
**Prevention:** Always enforce required security parameters (e.g., `if (!publicKey) return { valid: false, ... }`). Do not use default values like `null` for required cryptographic keys in production functions.
