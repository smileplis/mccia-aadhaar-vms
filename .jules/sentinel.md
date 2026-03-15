## 2024-10-24 - [Fix SD-JWT Signature Bypass]
**Vulnerability:** SD-JWT signature verification was completely bypassed in both `routes/api.js` and `api/callback.js` by explicitly passing `null` or omitting the `publicKey` argument to `verifySDJWT()`.
**Learning:** `verifySDJWT` function had a default permissive parameter (`publicKey = null`) which allowed bypassing signature verification during tests or development. This was left in production endpoints and completely broke authentication logic since `verificationResult.valid` didn't block unauthenticated payloads.
**Prevention:** Remove permissive defaults in security functions. Enforce explicit passing of the required cryptographic keys (e.g. `process.env.UIDAI_PUBLIC_KEY`) to correctly evaluate signatures.
