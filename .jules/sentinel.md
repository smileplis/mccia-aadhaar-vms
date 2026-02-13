## 2026-02-13 - [XML Injection]
**Vulnerability:** XML injection via unsanitized `txnId` in API callback responses.
**Learning:** The application parses incoming XML with regex (safe from XXE) but constructs outgoing XML responses using string concatenation, creating a reflected XML injection vulnerability.
**Prevention:** Always sanitize user input before embedding it in XML or HTML responses. Use a dedicated XML builder library or a strict escaping function for all dynamic values.
