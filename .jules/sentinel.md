## 2024-05-18 - [DOM-based XSS via visitor.photo]
**Vulnerability:** A DOM-based XSS vulnerability existed in `views/index.ejs` because user-controlled `visitor.photo` was injected directly into the DOM using `.innerHTML`.
**Learning:** Even if data is expected to be a base64 encoded image, treating it as safe for direct DOM injection can lead to XSS if an attacker controls the payload and breaks out of the `src` attribute.
**Prevention:** Always use safe DOM manipulation methods like `document.createElement()` and attribute assignments (`img.src = ...`) for dynamically generating elements with user-controlled data, avoiding `.innerHTML` entirely.
