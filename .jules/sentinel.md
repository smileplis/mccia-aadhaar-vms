# Sentinel's Security Journal

## 2024-05-23 - XML Injection in API Responses
**Vulnerability:** Reflected XML Injection in `/api/callback` due to unsanitized `txnId` interpolation in XML response strings.
**Learning:** Even when parsing inputs safely (via regex), constructing XML responses via string concatenation without escaping is vulnerable.
**Prevention:** Use a dedicated XML builder or rigorous escaping function (`utils/xml-sanitizer.js`) for all variable interpolation in XML.
