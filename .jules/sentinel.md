## 2024-05-24 - SD-JWT Authentication Bypass
**Vulnerability:** SD-JWT signatures were not verified. `verifySDJWT` defaulted to a `null` public key, implicitly trusting all payload claims and making the application vulnerable to authentication bypass.
**Learning:** Functions evaluating cryptographic signatures should be strictly typed and required to enforce valid keys explicitly, failing closed by default.
**Prevention:** Remove default parameters on cryptographic verification arguments, strictly validate presence of `process.env.UIDAI_PUBLIC_KEY` where needed, and explicitly assert `signatureValid === true`.
