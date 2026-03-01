
## 2024-03-01 - [CRITICAL] Authentication Bypass via Skipped SD-JWT Signature Verification
**Vulnerability:** The application was skipping SD-JWT signature verification entirely. Both `/api/callback` and `routes/api.js` passed `undefined` or `null` as the `publicKey` to `verifySDJWT`, which caused the utility function to skip the `verifyJWTSignature` step completely. This meant an attacker could forge any SD-JWT and it would be accepted as valid.
**Learning:** Utilities that have parameters to optionally skip security checks (e.g., `publicKey = null` to skip verification) are extremely dangerous because developers may accidentally omit the parameter or pass `null` when calling it in production, leaving the system completely insecure without any errors thrown.
**Prevention:**
1. Avoid optional security parameters that default to skipping verification. If signature verification must be skipped for testing, require an explicit, intentional flag like `skipVerificationForTestingOnly=true` rather than making the key parameter optional.
2. Always throw an error if a required configuration value (like a public key) is missing, rather than silently downgrading security.
