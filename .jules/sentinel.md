## 2025-02-23 - Reflected XML Injection in API
**Vulnerability:** Found a Reflected XML Injection vulnerability in `routes/api.js`. The `txnId` parameter from the request body was being interpolated directly into an XML response without sanitization. An attacker could inject arbitrary XML tags by providing a malicious `txnId`.
**Learning:** The application manually constructs XML responses using template literals instead of using a proper XML builder library. This manual string concatenation is prone to injection vulnerabilities if inputs are not sanitized.
**Prevention:** Always use a dedicated XML builder library or a robust sanitization utility when constructing XML responses. Ensure all user-controlled data is escaped before inclusion in XML.
