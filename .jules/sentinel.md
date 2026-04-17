## 2025-03-08 - Socket.io Cross-Site WebSocket Hijacking (CSWSH)
**Vulnerability:** Socket.io in `server.js` was configured with `cors: { origin: '*' }`, allowing any website to connect to the WebSocket server and potentially hijack sessions or read sensitive real-time data.
**Learning:** Overly permissive CORS in WebSocket configurations bypasses the Same-Origin Policy, leaving real-time communication vulnerable to cross-site attacks.
**Prevention:** Always restrict Socket.io `origin` to explicitly trusted domains (e.g., using environment variables for production and specific localhost ports for development).
