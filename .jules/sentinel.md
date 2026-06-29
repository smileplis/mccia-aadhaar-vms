## 2024-05-24 - [Information Leakage] Partial API Key Exposure
**Vulnerability:** The Gemini API key was partially exposed in application logs via geminiApiKey.substring(0, 10).
**Learning:** Logging partial secrets is a risk because it can expose parts of the key to logs, which may be accessible by unauthorized individuals or log aggregation systems.
**Prevention:** Never log secrets or API keys, even partially. Use generic success messages to confirm keys are loaded.
