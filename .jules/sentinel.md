## 2025-05-23 - XML Injection in API Callback
**Vulnerability:** Found unescaped user input (`txnId`) being directly interpolated into XML responses in the `/api/callback` endpoint. This allowed attackers to inject arbitrary XML tags by manipulating the Transaction ID.
**Learning:** The application manually constructs XML responses using template literals instead of using a proper XML builder library. This manual string concatenation approach is prone to injection flaws when input isn't sanitized.
**Prevention:** Use a dedicated XML builder library that handles escaping automatically, or strictly sanitize all dynamic inputs before embedding them in XML strings using a utility like `sanitizeXML`.
