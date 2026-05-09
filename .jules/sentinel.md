## 2024-05-28 - [DOM-based XSS in Photo Rendering]
**Vulnerability:** Found a DOM-based XSS vulnerability in `views/index.ejs` where user-controlled photo data (`visitor.photo`) was rendered using unsafe `.innerHTML`. The `/mock-callback` endpoint allowed bypassing Aadhaar verification to inject this data.
**Learning:** Dynamically generated UI elements relying on potentially manipulated input, even base64 encoded images, should not use `.innerHTML`.
**Prevention:** Always use safe DOM manipulation methods like `document.createElement()` and `.appendChild()` when rendering user-supplied content to prevent DOM-based XSS.
