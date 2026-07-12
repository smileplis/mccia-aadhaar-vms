## 2024-05-18 - Prototype Pollution in Session Status
**Vulnerability:** The `api/session-status.js` endpoint allowed arbitrary values for `txnId`, which was used as a key in the `sessions` object, leading to potential prototype pollution when a user submitted `__proto__` as the `txnId`.
**Learning:** Using untrusted user input directly as a key in a plain JavaScript object can expose the application to prototype pollution if the input matches special property names.
**Prevention:** Always validate and sanitize user input before using it as an object key. Explicitly block `__proto__`, `constructor`, and `prototype`, or use `Map` or objects with null prototypes (`Object.create(null)`) for key-value storage.
