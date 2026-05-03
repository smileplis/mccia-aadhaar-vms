## 2024-05-24 - [Auth Bypass]
**Vulnerability:** The `/mock-callback` development endpoint was exposed in production, allowing unauthenticated injection of mock visitor data to bypass the Aadhaar verification flow.
**Learning:** Development and mock endpoints must be strictly gated by environment variables (e.g., `NODE_ENV === 'development'`) to prevent them from becoming backdoors in production deployments.
**Prevention:** Always wrap test/mock routes in environment checks or register them only when running in development mode.
