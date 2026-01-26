## 2025-02-19 - Rate Limiting & Resource Management
**Vulnerability:** Missing rate limiting on computationally expensive endpoints (`/ocr-extract` handles 10MB images) and state-modifying endpoints.
**Learning:** High-impact DoS vectors (large payload processing + external API calls) existed without basic volume controls.
**Prevention:** Applied `express-rate-limit` early in the middleware chain (before body parsing) to reject requests before resource consumption.
