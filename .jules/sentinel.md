## 2024-05-24 - [CRITICAL] SD-JWT Signature Verification Bypass
**Vulnerability:** SD-JWT signatures were not being verified in `/api/callback` routes because the `verifySDJWT` function allows bypassing signature validation when the public key argument is null or omitted, and the callers were either not passing the public key or explicitly passing `null`. This permitted authentication bypass via forged verifiable credentials.
**Learning:** Functions that provide security validation mechanisms should default to secure configurations (e.g. failing validation if no key is provided, unless explicitly opted-in). If a validation function supports an insecure bypass mode for testing, callers in production routes must be thoroughly audited to ensure they pass the requisite keys and do not inadvertently invoke the bypass mode.
**Prevention:**
1. Enforce validation of the `UIDAI_PUBLIC_KEY` in environment variables before attempting to verify the signature.
2. Ensure that callers explicitly pass the public key and check both the `valid` and `signatureValid` fields of the verification result.
