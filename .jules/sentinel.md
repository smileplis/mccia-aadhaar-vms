## 2025-06-30 - Authentication Bypass via Missing Signature Verification
**Vulnerability:** The application skipped verifying SD-JWT signatures if a public key wasn't explicitly passed, silently accepting spoofed credentials and granting unauthorized access.
**Learning:** Default parameters (`publicKey = null`) combined with conditional logic to skip verification create a fail-open scenario that results in a severe authentication bypass. Cryptographic functions should always fail closed if required keys are absent.
**Prevention:** Always make security-critical parameters strictly typed and strictly required. Enforce valid key presence before performing signature checks, and fail immediately if keys are missing.
