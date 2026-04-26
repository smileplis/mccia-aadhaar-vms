## 2024-05-18 - [Fix CSWSH Vulnerability in Socket.io]
**Vulnerability:** Cross-Site WebSocket Hijacking (CSWSH) due to wildcard CORS origin (`origin: '*'`) in `server.js`.
**Learning:** The application initialized `Socket.io` allowing connections from any origin, which exposes WebSocket endpoints to malicious domains. If a user was authenticated or had active sessions, a malicious site could hijack the WebSocket connection and eavesdrop or spoof events.
**Prevention:** Always restrict `cors.origin` in WebSocket (and HTTP) servers to trusted domains. Utilize environment variables (e.g., `process.env.CORS_ORIGIN`) to dynamically configure valid origins, and safely fallback in production to restrictive defaults.
