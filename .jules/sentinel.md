
## 2025-02-24 - [CRITICAL] Prevented Cross-Site WebSocket Hijacking (CSWSH)
**Vulnerability:** The `Socket.io` server initialized with `cors: { origin: '*' }`, allowing any domain to connect to the WebSocket and access session events globally.
**Learning:** Overly permissive wildcard CORS policies for WebSockets expose users to Cross-Site WebSocket Hijacking, an attack where an attacker’s malicious site can read or manipulate the targeted application’s WebSocket connection on behalf of the victim.
**Prevention:** Dynamic CORS origin validation must be used. Default to allowing all origins (`*`) only in the `development` environment, and restrict it explicitly to allowed origins (`CORS_ORIGIN` or constructed from `DOMAIN`) in production.
