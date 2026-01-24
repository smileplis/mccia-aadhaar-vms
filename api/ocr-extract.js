// OCR Extract API endpoint using Gemini
module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { image } = req.body;

        if (!image) {
            return res.status(400).json({ error: 'No image data provided' });
        }

        const geminiApiKey = process.env.GEMINI_API_KEY;
        if (!geminiApiKey) {
            return res.status(503).json({ error: 'OCR service not configured' });
        }

        // Remove data URL prefix if present
        let imageData = image;
        if (imageData.includes(',')) {
            imageData = imageData.split(',')[1];
        }

        // Call Gemini API
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`;

        const payload = {
            contents: [{
                parts: [
                    {
                        text: `You are an OCR assistant. Extract contact information from this business card or ID image.

Return ONLY a valid JSON object with these exact fields:
{
  "name": "Full name of the person",
  "mobile": "Phone number (digits only, no spaces or dashes)",
  "email": "Email address",
  "designation": "Job title or designation",
  "company": "Company or organization name"
}

If any field is not visible or unclear, use an empty string "".
Return ONLY the JSON object, no explanations or markdown.`
                    },
                    {
                        inline_data: {
                            mime_type: "image/jpeg",
                            data: imageData
                        }
                    }
                ]
            }]
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`Gemini API error: ${response.status}`);
        }

        const result = await response.json();

        // Extract text from Gemini response
        let text = result.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

        // Clean up response
        text = text.trim();
        if (text.startsWith('```')) {
            text = text.split('\n').slice(1).join('\n');
        }
        if (text.endsWith('```')) {
            text = text.split('\n').slice(0, -1).join('\n');
        }
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();

        const extracted = JSON.parse(text);

        res.json({ success: true, data: extracted });

    } catch (error) {
        console.error('OCR extraction error:', error);
        res.status(500).json({ error: 'OCR extraction failed', message: error.message });
    }
};
