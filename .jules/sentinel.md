## 2025-05-04 - [Fix CSWSH]
**Vulnerability:** Cross-Site WebSocket Hijacking (CSWSH) vulnerability due to wildcard CORS policy `origin: '*'` in `server.js`.
**Learning:** Permissive CORS on WebSockets allows any domain to connect to the WebSocket server, potentially hijacking sessions or receiving sensitive events.
**Prevention:** Always restrict WebSocket origins to trusted domains or use environment variables to configure allowed origins.
