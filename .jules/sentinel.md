## 2024-05-24 - [Authentication Bypass]
**Vulnerability:** The SD-JWT signature verification logic in both the Express app (`routes/api.js`) and Vercel function (`api/callback.js`) skipped the public key verification step by passing `null` or omitting it entirely, leading to a critical authentication bypass.
**Learning:** Default parameters that weaken security (like allowing a `null` public key to skip verification) can inadvertently lead to insecure implementations if not strictly overridden. Cryptographic signature checks must fail closed by default.
**Prevention:** Remove default parameters that bypass security checks in cryptographic utilities. Enforce explicit passing of keys and strictly assert the validation result (e.g., `signatureValid === true`).
