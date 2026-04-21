## 2024-04-21 - [CRITICAL] Authentication Bypass via Development Endpoint
**Vulnerability:** The `/api/mock-callback` endpoint allowed anyone to bypass Aadhaar verification by directly injecting visitor data (including photos) to simulate an Aadhaar app callback, without proper environmental restrictions.
**Learning:** Development and mock endpoints that bypass authentication or core security mechanisms can become critical vulnerabilities if left accessible in production environments.
**Prevention:** Always restrict development, test, or mock endpoints using environmental checks (e.g., `process.env.NODE_ENV === 'development'`) or remove them entirely from production builds.
