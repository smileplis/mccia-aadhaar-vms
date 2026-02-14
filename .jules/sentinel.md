## 2025-02-21 - XML Injection via JSON Input
**Vulnerability:** XML injection in API responses due to reflecting unsanitized `txnId` from JSON requests.
**Learning:** Even if XML parsing is secure (regex), responses with content-type `application/xml` must sanitize all reflected data, especially if the input can come from other formats (like JSON) that allow characters forbidden in XML structure.
**Prevention:** Always sanitize user input before embedding it in XML templates. Use a dedicated XML builder or sanitizer.
