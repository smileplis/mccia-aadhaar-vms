## 2026-04-12 - [Enforce SD-JWT Signature Verification]
**Vulnerability:** The application allowed skipping JWT signature verification if the public key was not provided, allowing potential attackers to forge verifiable credentials.
**Learning:** Security mechanisms in utilities shouldn't silently degrade to insecure modes by default when configurations (like public keys) are missing or passed as null.
**Prevention:** Enforce required parameters for critical security functions and explicitly fail when missing.
