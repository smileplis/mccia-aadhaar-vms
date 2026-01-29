## 2025-05-15 - XML Injection in Callback Endpoint
**Vulnerability:** The `/api/callback` endpoint reflected user input (`txnId`) directly into an XML response without sanitization. This allowed attackers to inject arbitrary XML tags or scripts (XSS) into the response.
**Learning:** Manual string concatenation for generating XML responses is prone to injection vulnerabilities. While JSON handling is often safe by default in Express, custom XML responses require explicit sanitization.
**Prevention:** Avoid manual string construction for structured data like XML. Use a proper XML builder library that handles escaping automatically, or strictly sanitize all interpolated variables using an XML escaping function.
