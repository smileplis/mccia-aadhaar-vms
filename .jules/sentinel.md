## 2024-05-23 - XML Injection Vulnerability
**Vulnerability:** XML Injection in `/api/callback` endpoint via `txnId` reflection.
**Learning:** Manual construction of XML responses using template literals without sanitization is dangerous. Even if the request body is parsed via regex, the reflected value must be sanitized.
**Prevention:** Always use an XML builder library or a rigorous sanitization function when embedding user input into XML responses.
