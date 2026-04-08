## 2024-04-08 - [Unpatched DOM-based XSS in index.ejs]
**Vulnerability:** A DOM-based Cross-Site Scripting (XSS) vulnerability exists in `views/index.ejs` where `visitor.photo` is unsafely injected into the DOM using `.innerHTML`.
**Learning:** This is a typical vulnerability where data received from an endpoint (`/api/session-status` or `/api/mock-callback`) is directly injected into the DOM without sanitization, assuming that base64 encoded image data is safe, but it's possible to pass arbitrary HTML instead.
**Prevention:** Use DOM manipulation methods like `document.createElement('img')` and setting its `src` attribute instead of `.innerHTML` to insert user-provided image sources, or sanitize the data.

## 2024-04-08 - [Cross-Site WebSocket Hijacking in server.js]
**Vulnerability:** Socket.io uses an overly permissive wildcard CORS policy (`origin: '*'`) in `server.js`.
**Learning:** This allows any website to connect to the WebSocket server, potentially leading to unauthorized access to real-time events.
**Prevention:** The CORS origin should be restricted to trusted domains only.

## 2024-04-08 - [XML Injection in routes/api.js]
**Vulnerability:** User-provided `txnId` is reflected in XML error responses without escaping in the `/api/callback` endpoint.
**Learning:** Unsanitized user input reflected in XML responses can lead to XML injection attacks.
**Prevention:** Escape user input before including it in XML responses, or avoid using XML if not necessary.