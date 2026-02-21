# Sentinel's Journal - Critical Learnings

## 2024-05-22 - Reflected XML Injection in API Callback
**Vulnerability:** Reflected XML injection in `/api/callback`. The endpoint accepts XML or JSON bodies. When a JSON body with a malicious `txnId` string containing XML tags was sent, the server reflected this `txnId` directly into an XML error response without sanitization. This allowed attackers to modify the XML structure or inject new elements.
**Learning:** Even when an endpoint is designed to primarily handle XML (and uses regex to extract values), if it falls back to `JSON.parse` for flexible input handling, the parsed values can be arbitrary strings that break the XML syntax of the response. The vulnerability was subtle because the regex extraction for XML input was safe (`[^<]+`), but the JSON path was not validated.
**Prevention:** Always sanitize user input before embedding it in XML or HTML responses, regardless of the input format (JSON or XML). Use a dedicated XML builder or sanitizer function like `sanitizeXml` that escapes special characters (`&`, `<`, `>`, `"`, `'`).
