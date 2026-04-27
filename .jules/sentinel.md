## 2024-04-27 - [Sentinel] Fix Authentication Bypass in Mock Callback
**Vulnerability:** A development mock endpoint (`/api/mock-callback`) was accessible in production environments. An attacker could use this to bypass the external identity provider verification step entirely.
**Learning:** Development and test routes must be strictly gated using environment variables like `NODE_ENV`. Leaving them open risks critical authentication bypasses.
**Prevention:** Implement strict environment checks (e.g., `process.env.NODE_ENV === "development"`) early in the lifecycle of any mock or diagnostic route handler.
