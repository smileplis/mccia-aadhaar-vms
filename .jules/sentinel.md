## 2025-02-19 - [CRITICAL] Reflected XML Injection in Callback API
**Vulnerability:** The `/api/callback` endpoint reflected the `txnId` parameter directly into the XML response body without sanitization. An attacker could inject arbitrary XML tags, potentially altering the response structure or performing other XML-based attacks.
**Learning:** Template literals are convenient but dangerous for constructing structured formats like XML or HTML when user input is involved. Even "internal" IDs like `txnId` can be manipulated by a malicious client.
**Prevention:** Always sanitize user input before embedding it into XML, HTML, or SQL. Use dedicated libraries or builders instead of string concatenation where possible. For this case, a simple XML escaping function was sufficient.
