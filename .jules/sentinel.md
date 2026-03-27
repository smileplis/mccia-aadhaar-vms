## 2024-03-27 - [Overly Permissive WebSockets]
**Vulnerability:** Socket.io CORS policy was configured with `origin: '*'` in `server.js`, allowing any website to connect and potentially hijack sensitive WebSocket events (like `visit_verified`).
**Learning:** Even if the Express REST API is somewhat protected by same-origin policies by default, WebSockets bypass standard HTTP CORS unless explicitly configured in the Socket.io server instance.
**Prevention:** Always restrict Socket.io allowed origins based on environment variables (e.g., `process.env.CORS_ORIGIN`), and default to strict behavior (`false` or specific domains) in production environments.
