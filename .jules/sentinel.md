
## 2026-06-08 - [Fix DOM-based XSS in index.ejs]
**Vulnerability:** A DOM-based XSS vulnerability was found in `views/index.ejs`. The application took `visitor.photo` (which could be controlled via mock data or crafted API requests) and passed it directly to `.innerHTML` as part of an image tag construction.
**Learning:** Even fields not traditionally expected to contain scripts (like base64 photos) can carry XSS payloads if directly injected into the DOM via `.innerHTML`. The mock callback endpoint made this particularly exploitable as all fields were user-controlled.
**Prevention:** Always use safe DOM manipulation methods like `document.createElement()` and property assignment (`img.src = ...`) instead of string interpolation and `.innerHTML` when handling untrusted data, even for image sources.
