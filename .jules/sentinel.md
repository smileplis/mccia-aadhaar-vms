## 2024-05-18 - [Protecting Development Endpoints]
**Vulnerability:** The `/api/mock-callback` endpoint in `routes/api.js` lacked a `process.env.NODE_ENV !== 'development'` check, exposing it to potential authentication bypass in production environments.
**Learning:** Development and mock endpoints that bypass authentication or simulate external services must be strictly protected or removed in production environments to prevent unauthorized access.
**Prevention:** Ensure all development-only endpoints have a strict environment check (e.g., `process.env.NODE_ENV === 'development'`) at the very beginning of the route handler, or conditionally register these routes only when in development mode.
