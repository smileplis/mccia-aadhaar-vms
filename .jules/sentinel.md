## 2024-05-15 - [CSWSH] WebSocket CORS wildcard vulnerability
**Vulnerability:** A Cross-Site WebSocket Hijacking (CSWSH) vulnerability existed in `server.js` due to an unrestricted wildcard CORS policy (`origin: '*'`) in the Socket.io initialization.
**Learning:** This wildcard policy allowed any website to connect to the Socket.io server and potentially eavesdrop on or manipulate real-time visitor data and check-in events.
**Prevention:** Socket.io CORS origin should always be restricted using environment variables (e.g., `process.env.ALLOWED_ORIGINS` or `process.env.DOMAIN`) in production, and only fallback to `*` in development if absolutely necessary.
