## 2026-02-18 - XML Injection in Callback Endpoint
**Vulnerability:** The `/api/callback` endpoint reflected user-controlled `TxnID` directly into an XML response body without sanitization. This allowed attackers to inject arbitrary XML tags, potentially altering the response structure or misleading parsers.
**Learning:** The application constructs XML responses manually using template literals rather than using a proper XML builder library. This manual string concatenation pattern often overlooks encoding requirements for special characters like `<` and `>`.
**Prevention:** Always use a dedicated XML builder library that handles escaping automatically, or use a robust sanitization utility for any user input embedded in XML. Added `utils/xml-sanitizer.js` to address this.
