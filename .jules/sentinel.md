## 2024-05-15 - [DOM-based XSS in User Photo Render]
**Vulnerability:** User-provided photo data (`visitor.photo`) was inserted directly into the DOM using the unsafe `.innerHTML` property in `views/index.ejs`.
**Learning:** The mock callback endpoint allows arbitrary photo data insertion for development, making it possible to inject malicious payloads. Even if it's assumed to be a valid base64 image in production, relying on `.innerHTML` to render user data introduces a DOM-based XSS vector if any validation fails or is bypassed.
**Prevention:** Always use safe DOM manipulation methods like `document.createElement()` and assign properties directly (e.g., `img.src = ...`) rather than interpolating user-controlled strings into `.innerHTML`.
