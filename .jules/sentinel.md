## 2024-03-19 - [Missing Signature Validation in Aadhaar SD-JWT]
**Vulnerability:** SD-JWT signature verification defaults to a permissive state (bypassing signature validation) when `publicKey` is omitted or passed as `null`. In `routes/api.js` and `api/callback.js`, it is explicitly called with `null` or omitted, meaning any forged credential structure can bypass Aadhaar identity verification.
**Learning:** `verifySDJWT` allows skipping signature validation for development/testing, but it was left skipped in production endpoints.
**Prevention:** Make `process.env.UIDAI_PUBLIC_KEY` mandatory and explicitly pass it to `verifySDJWT`, explicitly rejecting requests if the key is missing or the signature is invalid.
