## 2026-03-17 - [DOM XSS]
**Vulnerability:** Unsafe use of innerHTML for user-controlled image src in views/index.ejs.
**Learning:** Even image data from APIs or mock callbacks can be vectors for XSS if inserted directly into DOM via innerHTML instead of setting properties on created elements.
**Prevention:** Always use safe DOM manipulation (e.g., document.createElement, textContent) for handling untrusted data.
