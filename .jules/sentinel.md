## 2024-05-18 - [API Key Exposure in Logs]
**Vulnerability:** Information leakage where the `GEMINI_API_KEY` was partially exposed in application logs via `geminiApiKey.substring(0, 10)`.
**Learning:** Hardcoded substring lengths on sensitive secrets can still expose enough entropy to compromise the key or help attackers confirm leaked keys.
**Prevention:** Never log any portion of secrets or API keys. Use generic messages like "API Key configured successfully" instead.
