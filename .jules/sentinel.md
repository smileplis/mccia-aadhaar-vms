## 2024-05-18 - [Authorization Bypass in /api/mock-callback]
**Vulnerability:** The `/api/mock-callback` endpoint was exposed in non-development environments, allowing attackers to simulate a verified Aadhaar callback and bypass the authentication process.
**Learning:** Development and debugging endpoints must always have strict environment-based access controls to prevent accidental exposure in production.
**Prevention:** Implement `process.env.NODE_ENV !== 'development'` checks at the beginning of all mock or debug endpoints.
