## 2025-05-30 - XML Injection Vulnerability
**Vulnerability:** Reflected XML Injection in `/api/callback`. The `txnId` parameter was directly embedded in XML responses without sanitization. This could allow attackers to inject arbitrary XML content or potentially XSS if the XML is rendered in a browser.
**Learning:** Even when using template literals for "simple" XML responses, user input must always be sanitized. The application accepted both JSON and XML input but always returned XML for errors, creating a vector where JSON input could manipulate XML output.
**Prevention:** Created a reusable `escapeXml` utility and applied it to all XML generation points involving user input. Added a regression test to verify sanitization.
