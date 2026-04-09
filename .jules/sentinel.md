## 2024-04-09 - XML Injection in XML Responses
**Vulnerability:** XML injection exists in `routes/api.js` where the user-provided `txnId` is reflected directly in XML error responses.
**Learning:** Returning unescaped dynamic input in structured formats like XML allows malicious actors to inject arbitrary elements.
**Prevention:** Always escape dynamic values before rendering them into XML or HTML, or construct elements via safe APIs.
