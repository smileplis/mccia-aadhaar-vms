## 2024-05-24 - Signature Verification Bypass in SD-JWT
**Vulnerability:** The SD-JWT verification function (`verifySDJWT`) was being called with `null` for the public key parameter, explicitly disabling signature verification and allowing any forged credential to bypass authentication.
**Learning:** Default permissive states in security functions (like falling back to skipping signature verification if the key is `null`) can lead to critical bypasses when developers mistakenly use `null` in production or when environment variables are missing.
**Prevention:** Always require cryptographic keys explicitly and fail securely (throw an error or return invalid) rather than bypassing checks when keys are absent. Configure production environments strictly.
