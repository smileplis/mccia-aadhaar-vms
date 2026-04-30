## 2024-05-30 - Prevent DOM-based XSS in Kiosk UI
**Vulnerability:** A DOM-based XSS vulnerability existed in `views/index.ejs` where user-controlled photo data (from mock callbacks or manual check-ins) was unsafely injected into the DOM via `.innerHTML = '<img src="data:image/jpeg;base64,' + visitor.photo + '...>'`.
**Learning:** Even when handling base64 encoded data, `innerHTML` can be exploited if the input isn't properly sanitized or if the interpolation allows breaking out of HTML attributes (e.g., injecting an `onload` handler on the `img` tag).
**Prevention:** Always use safe DOM manipulation methods like `document.createElement()` and `element.appendChild()` when handling any dynamic or potentially untrusted input, even if the data format seems restrictive.
