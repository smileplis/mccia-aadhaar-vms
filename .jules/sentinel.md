## 2026-02-06 - XML Injection in API Callbacks
**Vulnerability:** Reflected XML injection (potential XSS) in `/api/callback` due to manual XML string construction using untrusted input (`txnId`).
**Learning:** The application manually constructs XML responses using template literals without sanitization.
**Prevention:** Use the `escapeXML` utility in `utils/xml-sanitizer.js` for any dynamic values injected into XML strings.
