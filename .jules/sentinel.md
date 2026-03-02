## 2025-05-24 - [Fix Overly Permissive CORS]
**Vulnerability:** Socket.io was configured with `origin: '*'`, allowing any origin to connect.
**Learning:** Defaulting to '*' in CORS allows potential Cross-Site WebSocket Hijacking (CSWSH) or unauthorized access to real-time events.
**Prevention:** Use specific origins like `process.env.CORS_ORIGIN` or a restricted fallback instead of a wildcard.
