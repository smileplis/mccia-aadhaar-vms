## 2025-02-14 - Fix Cross-Site WebSocket Hijacking in Socket.io
**Vulnerability:** Socket.io was configured with `cors: { origin: '*' }`, allowing any website to connect and potentially intercept/spoof WebSocket messages.
**Learning:** Hardcoded wildcard CORS is a critical security risk for authenticated WebSocket connections.
**Prevention:** Always use environment variables for CORS origin and default to secure behavior (`false` or specific domains) in production environments.
