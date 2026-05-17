## 2024-03-31 - [Cross-Site WebSocket Hijacking]
**Vulnerability:** Socket.io CORS policy configured with `origin: '*'` allowed any domain to establish a WebSocket connection and potentially eavesdrop or spoof events on behalf of the user.
**Learning:** Defaulting configurations for easy local development (e.g. wildcard CORS) causes significant security liabilities in production environments and requires an explicit environment-based check to override.
**Prevention:** Use an environment variable for the `CORS_ORIGIN` defaulting to false (strict mode) to prevent unauthorized origins from reading sensitive socket data.
