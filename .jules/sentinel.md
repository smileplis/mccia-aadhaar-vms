## 2025-03-16 - [CRITICAL] Authentication Bypass via Permissive Default Parameter
**Vulnerability:** The `/api/callback` endpoints in both `routes/api.js` and `api/callback.js` were vulnerable to an authentication bypass. The `verifySDJWT` utility was either called with `null` for the `publicKey` parameter or the parameter was omitted entirely, which caused the utility to default to a permissive state that skipped signature verification.
**Learning:** Default parameters in security-critical utility functions (e.g., `verifySDJWT(sdJwt, publicKey = null)`) can easily lead to "fail open" scenarios if not carefully managed or if callers incorrectly assume strict validation is the default. This allows an attacker to bypass authentication by submitting an unsigned or invalidly signed SD-JWT.
**Prevention:**
1. Avoid "fail open" defaults in security utilities; make parameters like `publicKey` required.
2. Explicitly load and pass required security keys from the environment (e.g., `process.env.UIDAI_PUBLIC_KEY`).
3. Explicitly check that `signatureValid` is `true` after verification, rather than relying solely on a generic `valid` flag that may not account for skipped checks.
