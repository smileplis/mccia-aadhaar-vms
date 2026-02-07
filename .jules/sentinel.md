## 2025-02-12 - [Node.js Session Cleanup blocking tests]
**Vulnerability:** N/A (Test Environment Issue)
**Learning:** `setInterval` in Node.js keeps the event loop alive, preventing tests from exiting cleanly unless `process.exit()` is used or the interval is `unref()`'d.
**Prevention:** Always `unref()` long-running background intervals in server code if they don't need to keep the process alive, or provide a way to stop them during tests.
