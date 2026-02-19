## 2026-02-19 - XML Injection in API Callback
**Vulnerability:** Reflected user input (txnId) in XML response without sanitization allowed XML injection.
**Learning:** Manual XML construction using template literals is dangerous even with Regex parsing, as the response generation is separate from parsing.
**Prevention:** Always use an XML serializer or escape utility for dynamic values in XML responses.
