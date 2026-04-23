
## 2024-05-24 - Unprotected Mock Endpoint Exposes Auth Bypass
**Vulnerability:** The `/api/mock-callback` endpoint, used to simulate Aadhaar verification, was accessible in any environment, allowing authentication bypass.
**Learning:** Development endpoints that bypass core security mechanisms must be strictly gated by environment checks or removed entirely in production builds. The risk of exposing a mock endpoint is equivalent to a full authentication bypass.
**Prevention:** Always verify `process.env.NODE_ENV === 'development'` before handling requests in mock or debug endpoints.
