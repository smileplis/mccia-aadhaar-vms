## 2025-02-14 - [CRITICAL] Fix Authentication Bypass in mock-callback
**Vulnerability:** The `/api/mock-callback` endpoint allowed bypassing Aadhaar verification in production environments because it lacked a `NODE_ENV` check.
**Learning:** Development endpoints that simulate or mock security controls (like authentication or identity verification callbacks) must strictly enforce environment restrictions to prevent them from being weaponized in production. The absence of a strict environment check left the application vulnerable to complete identity spoofing.
**Prevention:** Always wrap development/mock endpoints with strict checks (e.g., `process.env.NODE_ENV === 'development'`) or isolate them in separate development-only routes files that are not loaded in production.
