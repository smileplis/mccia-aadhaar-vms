## 2026-06-16 - [Fix CSWSH vulnerability]
**Vulnerability:** Cross-Site WebSocket Hijacking (CSWSH) vulnerability due to permissive wildcard `*` CORS origin in Socket.io configuration.
**Learning:** Wildcard CORS on WebSockets can allow malicious sites to hijack sessions and listen to sensitive real-time events.
**Prevention:** Always restrict Socket.io CORS `origin` using the configured domain in production environments.
