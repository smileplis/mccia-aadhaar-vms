## 2025-02-23 - Reflected XML Injection via JSON Input
**Vulnerability:** `routes/api.js` accepts JSON input but returns XML responses, reflecting the input `txnId` directly into the XML structure without sanitization. This allowed attackers to inject arbitrary XML tags by sending a JSON payload.
**Learning:** Supporting multiple input formats (JSON/XML) while enforcing a single output format (XML) creates injection vectors if input from the structured format (JSON) is not treated as untrusted text when constructing the output format (XML).
**Prevention:** Always sanitize user input before reflecting it in a different format context. Use dedicated XML builders or rigorous escaping for all variable interpolation in XML templates.
