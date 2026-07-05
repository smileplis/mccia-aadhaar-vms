
## 2024-05-18 - SD-JWT Signature Verification Bypass
**Vulnerability:** SD-JWT signature verification could be bypassed entirely by supplying `null` as the public key parameter or exploiting missing validation checks on the return value of `verifySDJWT`.
**Learning:** Functions performing critical security checks (like signature validation) must enforce required parameters and not fall back to "valid" if a key is missing. Additionally, callers must strictly verify the return object's status.
**Prevention:** Make cryptographic parameters mandatory in verification functions and explicitly throw or return validation errors if omitted. Always check the `.valid` property on verification results before granting access.
