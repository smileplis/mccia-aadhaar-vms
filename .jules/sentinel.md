## 2024-04-16 - Prevent Authentication Bypass in Production via Mock Callback
**Vulnerability:** The `/api/mock-callback` endpoint was exposed in production environments, allowing anyone to bypass Aadhaar authentication by simulating a valid callback payload (`{ txnId, name, mobile, photo }`).
**Learning:** Development/mock endpoints can easily leak into production if not explicitly guarded. This is particularly dangerous when they mutate state (like authenticating a session).
**Prevention:** Always wrap development endpoints and features with explicit environment checks (`process.env.NODE_ENV !== 'development'`) to ensure they return `403 Forbidden` in production settings.
