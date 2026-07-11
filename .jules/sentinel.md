## 2026-07-11 - [Sensitive Data Exposure in Logs]
**Vulnerability:** Partial exposure of `GEMINI_API_KEY` (first 10 characters) in application logs.
**Learning:** Developers often log partial keys for debugging (e.g. `apiKey.substring(0, 10)`), which still exposes sensitive cryptographic material that can be used to identify or brute-force the key.
**Prevention:** Never log API keys, even partially. Always use generic success/failure messages for authentication or configuration checks.
