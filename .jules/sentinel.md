# Sentinel's Journal

## 2024-05-22 - SD-JWT Signature Verification Skipped
**Vulnerability:** The `verifySDJWT` function in `routes/api.js` is called with `null` as the public key, explicitly skipping signature verification.
**Learning:** The application is currently insecure by design regarding credential verification, likely due to missing PKI infrastructure in development.
**Prevention:** Always enforce signature verification in production. Ensure public keys are available and loaded.

## 2024-05-22 - Reflected XML Injection in Callback
**Vulnerability:** User-controlled `TxnID` was reflected verbatim in XML responses, allowing XSS/XML injection.
**Learning:** Even in API responses (`application/xml`), reflected input must be sanitized to prevent injection attacks or confusion.
**Prevention:** Use a dedicated XML sanitizer for any user input embedded in XML templates.
