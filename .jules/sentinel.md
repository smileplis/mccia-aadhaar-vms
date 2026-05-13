## 2024-05-15 - [Development Endpoint Exposure]
**Vulnerability:** Development endpoint (`/api/mock-callback`) lacked environment check, potentially allowing mock data injection in production.
**Learning:** Always explicitly gate endpoints intended only for testing/development with environment variable checks (`process.env.NODE_ENV === 'development'`).
**Prevention:** Implement strict environment checks on any mock or test endpoints to ensure they are inaccessible in production environments.
