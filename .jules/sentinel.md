## 2025-02-27 - [CSWSH in Socket.io Configuration]
**Vulnerability:** Permissive wildcard (`*`) CORS configuration in Socket.io `Server` initialization allows Cross-Site WebSocket Hijacking (CSWSH), potentially enabling malicious sites to intercept or spoof real-time visit verification events.
**Learning:** Default or development-focused wildcard CORS settings in WebSockets are a common oversight that silently fail open in production environments, exposing real-time session data.
**Prevention:** Always use environment-aware, dynamic CORS configurations for WebSockets, explicitly restricting the `origin` to trusted domains in production environments.
