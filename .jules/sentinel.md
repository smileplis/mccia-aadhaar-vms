## 2024-06-04 - [High] DOM-based XSS via visitor.photo

**Vulnerability:** A DOM-based Cross-Site Scripting (XSS) vulnerability was found in `views/index.ejs`. When rendering the visitor's photo, the application used `elements.visitorPhoto.innerHTML = \`<img src="data:image/jpeg;base64,\${visitor.photo}" alt="Photo" />\`;`. If an attacker could inject malicious data into the `visitor.photo` field (for example, through the mock callback endpoint or a compromised Aadhaar verification), it could lead to JavaScript execution.

**Learning:** `innerHTML` should never be used with data that originates from user input or external, potentially untrusted sources (even if the source is an internal mock endpoint or third-party service). The risk is compounded here because the application has a mock endpoint that allows directly setting these fields.

**Prevention:** Always use safe DOM manipulation methods like `document.createElement()` and assign properties securely (e.g., `img.src = ...`, `element.textContent = ...`) when dealing with user-controlled data.
