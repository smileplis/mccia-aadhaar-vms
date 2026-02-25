## 2024-05-23 - XML Injection in API Responses
**Vulnerability:** Reflected XML Injection in `POST /api/callback` endpoint. User-controlled `txnId` was interpolated directly into XML response strings using template literals without sanitization.
**Learning:** Manual construction of XML/HTML responses using template literals is prone to injection vulnerabilities if inputs are not strictly sanitized. Even in API endpoints returning structured data (XML), injection is possible.
**Prevention:** Always use a dedicated XML builder library or a strict sanitization function (escaping `< > & ' "`) when embedding user input into XML. Avoid manual string concatenation for structured formats.
