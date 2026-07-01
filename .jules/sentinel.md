
## 2025-02-20 - [Authentication Bypass] Fixed default-allow logic in SD-JWT Signature Verification
**Vulnerability:** The verifySDJWT function defaulted to allowing a `null` publicKey, causing it to bypass signature validation and mark SD-JWT credentials as valid even without checking authenticity.
**Learning:** Cryptographic signature verification functions must fail closed by default. Optional parameters for essential security configurations (like a public key) should be avoided because callers may forget to provide them, leading to silent authentication bypass.
**Prevention:** Remove default fallbacks for required keys (e.g., changing `publicKey = null` to `publicKey`), explicitly require them, and fail securely if they are missing or verification fails.
