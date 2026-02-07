## 2025-10-26 - Reflected XSS in XML Response
**Vulnerability:** Found a reflected Cross-Site Scripting (XSS) / XML Injection vulnerability in `POST /api/callback`. The endpoint reflected the user-supplied `txnId` directly into an XML response without sanitization.
**Learning:** The application uses `express.text({ type: '*/*' })` to parse bodies and attempts to handle both XML and JSON, but constructs XML responses using template literals without escaping. This pattern (manual XML construction) is prone to injection.
**Prevention:** Always use an XML builder library or a helper function to escape special characters (`<`, `>`, `&`, `'`, `"`) when inserting user input into XML. Added `escapeXml` helper and applied it.
