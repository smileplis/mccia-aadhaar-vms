## 2024-05-19 - [Missing Signature Verification in SD-JWT Validation]
**Vulnerability:** SD-JWT signature verification is explicitly bypassed during Aadhaar callback processing.
**Learning:** Hardcoded `null` passed to `verifySDJWT` in both `routes/api.js` and `api/callback.js` ignores UIDAI's digital signature, allowing forged credentials to grant access.
**Prevention:** Enforce signature verification by passing a public key (e.g., from `process.env.UIDAI_PUBLIC_KEY`) to `verifySDJWT`. Fail the verification if the key is missing or the signature is invalid.
