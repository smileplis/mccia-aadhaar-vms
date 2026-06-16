
## 2024-05-24 - Cross-Site WebSocket Hijacking (CSWSH) in Socket.io
**Vulnerability:** The Socket.io instance in `server.js` was configured with `cors: { origin: '*' }`. This wildcard configuration allowed any website to connect to the WebSocket server on behalf of a user, potentially hijacking their active session or receiving sensitive verification updates (like `visit_verified`).
**Learning:** WebSocket implementations require strict CORS policies just like standard HTTP endpoints. A wildcard origin in WebSockets nullifies the Same-Origin Policy for real-time communications, which is especially dangerous for authentication/verification flows.
**Prevention:** Always restrict Socket.io/WebSocket `origin` to specific trusted domains or use `false` to restrict to the same origin by default. Never use `*` for WebSocket connections handling sensitive data or sessions.
