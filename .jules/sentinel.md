## 2025-02-28 - [XML Injection]
**Vulnerability:** The `/api/callback` endpoint constructed XML responses using unsanitized template literals (`<TxnID>${txnId}</TxnID>`), allowing an attacker to inject arbitrary XML tags by providing a malicious `txnId` via a JSON payload.
**Learning:** Even if incoming requests extract values via regex or JSON parsing, echoing those values back in an XML response without escaping creates an XML injection vector.
**Prevention:** Always sanitize/escape user inputs (like `&`, `<`, `>`, `"`, `'`) before embedding them in constructed XML strings, or use a proper XML serialization library.
