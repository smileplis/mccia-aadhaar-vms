## 2024-03-01 - [Cross-Site WebSocket Hijacking]
**Vulnerability:** Socket.io server was configured with `cors: { origin: "*" }`, allowing any domain to connect to the WebSocket server.
**Learning:** This is a critical security vulnerability known as Cross-Site WebSocket Hijacking (CSWSH). It allows an attacker to connect to the WebSocket server from an unauthorized domain and send malicious payloads or steal sensitive data.
**Prevention:** Always configure WebSocket servers with a strict CORS policy that only allows trusted domains to connect. Use `process.env.CORS_ORIGIN || false` to ensure that a secure default is applied if the environment variable is not set.
