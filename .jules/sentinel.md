## 2024-05-22 - XML Injection in Callback
**Vulnerability:** Reflected XML injection in the `/api/callback` endpoint where `txnId` was embedded in XML response without sanitization.
**Learning:** Even when content-type is `application/xml`, manual XML construction using template literals is dangerous if user input is not escaped.
**Prevention:** Always escape XML special characters (`<`, `>`, `&`, `"`, `'`) when constructing XML responses, or use an XML builder library that handles this automatically.
