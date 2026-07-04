## 2024-07-04 - [Fix CSWSH Vulnerability]
**Vulnerability:** Cross-Site WebSocket Hijacking (CSWSH) due to wildcard `origin: '*'` in Socket.io CORS configuration, allowing any malicious domain to connect to the WebSocket server and potentially steal sensitive visitor data emitted globally.
**Learning:** Using permissive wildcard CORS settings for WebSockets undermines the Same-Origin Policy, exposing applications to attacks where malicious sites can hijack authenticated or semi-authenticated socket connections.
**Prevention:** Always restrict WebSocket CORS origins to a strict whitelist of known, trusted domains, and utilize environment variables to configure allowed origins appropriately across different environments (development vs production).
