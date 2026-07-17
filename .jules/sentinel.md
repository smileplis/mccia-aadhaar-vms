## 2025-02-18 - [Fix Authentication Bypass in api/session-status.js]
**Vulnerability:** The `POST` method in `api/session-status.js` was unauthenticated. Anyone could send a POST request with an arbitrary `txnId` and set its status to verified with spoofed visitor data, bypassing the Aadhaar verification completely.
**Learning:** For serverless functions simulating WebSockets via polling/status updates, state mutation endpoints must be protected with the same rigor as the core application (e.g., via an API key checking mechanism), otherwise they provide a trivial bypass route.
**Prevention:** Ensure all endpoints that modify critical application state, especially those meant for internal webhooks or callbacks, have explicit authentication checks using environment secrets.
