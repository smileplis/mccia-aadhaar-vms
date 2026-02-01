## 2024-05-23 - XML Injection in Callback API
**Vulnerability:** The `/api/callback` endpoint constructed XML error responses using user-supplied `TxnID` without sanitization, leading to XML Injection and Reflected XSS.
**Learning:** Manually constructing XML/HTML from strings using template literals is dangerous if inputs are not sanitized.
**Prevention:** Always use an XML builder library or sanitization function (like `escapeXML`) when embedding user input into XML responses.
