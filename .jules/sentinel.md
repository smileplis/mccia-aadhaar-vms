## 2024-05-22 - XML Injection in API Callback
**Vulnerability:** Reflected XML Injection in `/api/callback` endpoint. The code extracted `txnId` from JSON input and interpolated it directly into an XML response string without sanitization.
**Learning:** Even when parsing JSON, if the response is XML (or HTML) and includes the input, it must be escaped. Relying on "input was JSON so it's safe" is a fallacy when the output context changes.
**Prevention:** Always use an XML sanitizer (escape special characters `< > & " '`) when constructing XML responses dynamically, or use a proper XML builder library instead of string concatenation.
