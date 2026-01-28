## 2024-05-22 - [Skipped Signature Verification]
**Vulnerability:** The `verifySDJWT` function allowed skipping signature verification if the public key was null, and the `/api/callback` endpoint explicitly passed `null`.
**Learning:** Security features like signature verification are sometimes bypassed for "development/testing" but left in production code paths, creating critical vulnerabilities where credentials can be forged.
**Prevention:** Enforce signature verification by default and fail if keys are missing. Do not allow `null` keys to bypass checks in production code. Ensure production configuration always includes required keys.
**Status:** Fixed.
