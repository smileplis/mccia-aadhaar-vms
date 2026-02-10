## 2024-05-23 - Manual XML Construction Vulnerability
**Vulnerability:** Reflected XML injection in API responses due to unescaped user input (`txnId`).
**Learning:** The codebase constructs XML responses using template literals without any sanitization, assuming input is safe.
**Prevention:** Always escape user input before interpolating it into XML or HTML contexts. Use the `utils/xml-sanitizer.js` helper.
