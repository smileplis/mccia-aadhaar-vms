## 2024-06-09 - [CRITICAL] Authorization Bypass via Mock Endpoint Exposure
**Vulnerability:** The `/api/mock-callback` endpoint (used for bypassing Aadhaar verification during development) lacked an environment check, making it accessible in production and allowing complete bypass of the core security mechanism.
**Learning:** Development-only routes or mock endpoints must have strict environment checks (e.g., `process.env.NODE_ENV !== 'development'`) to ensure they cannot be exploited in a production environment. Code structure mimicking real functionality is often dangerous if not sandboxed correctly.
**Prevention:** Always verify that mock, test, or developer-helper endpoints contain environment-level access controls. Never deploy unprotected bypass endpoints to production.
