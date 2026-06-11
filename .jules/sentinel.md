## 2026-06-11 - Authorization Bypass in Mock Callback
**Vulnerability:** The `/api/mock-callback` endpoint allowed bypassing Aadhaar verification without checking the environment. This means anyone could trigger a valid session completion with arbitrary visitor data in production.
**Learning:** Development-only mock endpoints left active without an explicit environment check (`process.env.NODE_ENV !== 'development'`) expose dangerous functionality and bypass core authentication/authorization controls.
**Prevention:** Always wrap mock or development endpoints with an explicit environment check that returns 403 Forbidden in production, or register these routes only when in a development environment.
