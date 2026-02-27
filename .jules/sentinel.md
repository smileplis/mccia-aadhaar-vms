# Sentinel's Security Journal

## 2024-05-23 - XML Injection in Callback
**Vulnerability:** The `/api/callback` endpoint directly reflected the user-supplied `txnId` into an XML response without sanitization.
**Learning:** Even when parsing JSON input, if the output format is XML, all reflected data must be XML-escaped. The application prioritized JSON parsing but still returned XML, creating a context confusion.
**Prevention:** Always sanitize data before interpolating it into XML templates. Use a dedicated XML builder or a sanitization utility like `utils/xml-sanitizer.js`.
