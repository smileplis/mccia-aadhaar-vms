## 2024-05-24 - [API Key Exposure in Logs]
**Vulnerability:** GEMINI_API_KEY was partially exposed (first 10 characters) in standard application logging.
**Learning:** Even partial logging of API keys can lead to compromise, especially for keys where a significant portion of entropy is exposed.
**Prevention:** Never log secrets, passwords, or API keys, even partially. Use generic success messages instead.
