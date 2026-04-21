/**
 * API Routes for MCCIA Visitor Management System
 * Enhanced with pre-check-in form and Google Sheets integration
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const { generateQRSession } = require('../utils/aadhaar-compression');
const { verifySDJWT, extractVisitorData } = require('../utils/sd-jwt-verifier');
const { sanitizeXML } = require('../utils/xml-sanitizer');

// Load RSA private key
const privateKeyPath = path.join(__dirname, '../keys/private.pem');
let privateKey = null;

try {
    privateKey = fs.readFileSync(privateKeyPath, 'utf8');
} catch (error) {
    console.error('Warning: Could not load private key:', error.message);
}

// Load configuration data
const configPath = path.join(__dirname, '../data/config.json');
let config = { branches: [], employees: [], purposes: [] };

try {
    config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
} catch (error) {
    console.error('Warning: Could not load config:', error.message);
}

// In-memory session store
const sessions = new Map();

// Session cleanup interval (every 5 minutes)
setInterval(() => {
    const now = new Date();
    for (const [txnId, session] of sessions) {
        if (new Date(session.expiresAt) < now) {
            sessions.delete(txnId);
        }
    }
}, 5 * 60 * 1000);

/**
 * GET /api/config
 * Get branches, employees, and purposes configuration
 */
router.get('/config', (req, res) => {
    res.json({
        branches: config.branches,
        employees: config.employees,
        purposes: config.purposes
    });
});

/**
 * GET /api/employees/:branchId
 * Get employees filtered by branch
 */
router.get('/employees/:branchId', (req, res) => {
    const { branchId } = req.params;
    const employees = config.employees.filter(e => e.branchId === branchId);
    res.json({ employees });
});

/**
 * POST /api/start-checkin
 * Start a check-in session with visitor context
 */
router.post('/start-checkin', express.json(), (req, res) => {
    try {
        const { branchId, hostId, companyName, purpose, otherPurpose } = req.body;

        if (!branchId || !hostId || !companyName) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['branchId', 'hostId', 'companyName']
            });
        }

        // Find branch and host details
        const branch = config.branches.find(b => b.id === branchId);
        const host = config.employees.find(e => e.id === hostId);

        if (!branch || !host) {
            return res.status(404).json({ error: 'Branch or host not found' });
        }

        if (!privateKey) {
            return res.status(500).json({
                error: 'Server configuration error',
                message: 'Private key not configured'
            });
        }

        const callbackUrl = process.env.CALLBACK_URL || `http://localhost:${process.env.PORT || 3000}/api/callback`;
        const domain = process.env.DOMAIN || 'localhost';

        // Generate QR session
        const qrSession = generateQRSession(privateKey, callbackUrl, domain);

        // Store session with visitor context
        sessions.set(qrSession.txnId, {
            ...qrSession,
            status: 'pending',
            verifiedData: null,
            context: {
                branchId,
                branchName: branch.name,
                hostId,
                hostName: host.name,
                hostEmail: host.email,
                companyName,
                purpose: purpose === 'Other' ? otherPurpose : purpose
            }
        });

        res.json({
            success: true,
            txnId: qrSession.txnId,
            qrData: qrSession.qrData,
            expiresAt: qrSession.expiresAt,
            context: {
                branchName: branch.name,
                hostName: host.name
            }
        });

    } catch (error) {
        console.error('Start check-in error:', error);
        res.status(500).json({
            error: 'Check-in initialization failed',
            message: error.message
        });
    }
});

/**
 * GET /api/generate-qr
 * Generate a new QR code session (backward compatible)
 */
router.get('/generate-qr', (req, res) => {
    try {
        if (!privateKey) {
            return res.status(500).json({
                error: 'Server configuration error',
                message: 'Private key not configured'
            });
        }

        const callbackUrl = process.env.CALLBACK_URL || `http://localhost:${process.env.PORT || 3000}/api/callback`;
        const domain = process.env.DOMAIN || 'localhost';

        const session = generateQRSession(privateKey, callbackUrl, domain);

        sessions.set(session.txnId, {
            ...session,
            status: 'pending',
            verifiedData: null,
            context: null
        });

        res.json({
            success: true,
            txnId: session.txnId,
            qrData: session.qrData,
            expiresAt: session.expiresAt,
            qrLength: session.qrData.length
        });

    } catch (error) {
        console.error('QR generation error:', error);
        res.status(500).json({
            error: 'QR generation failed',
            message: error.message
        });
    }
});

/**
 * GET /api/session/:txnId
 * Get session status
 */
router.get('/session/:txnId', (req, res) => {
    const { txnId } = req.params;
    const session = sessions.get(txnId);

    if (!session) {
        return res.status(404).json({
            error: 'Session not found',
            txnId
        });
    }

    res.json({
        txnId,
        status: session.status,
        expiresAt: session.expiresAt,
        context: session.context,
        verifiedData: session.status === 'verified' ? session.verifiedData : null
    });
});

/**
 * POST /api/callback
 * Receive SD-JWT from Aadhaar app
 */
router.post('/callback', express.text({ type: '*/*' }), async (req, res) => {
    try {
        let txnId, credential;

        // Parse request body (support both JSON and XML)
        if (typeof req.body === 'string') {
            const txnMatch = req.body.match(/<TxnID>([^<]+)<\/TxnID>/);
            const credMatch = req.body.match(/<Credential>([^<]+)<\/Credential>/);

            if (txnMatch && credMatch) {
                txnId = txnMatch[1];
                credential = credMatch[1];
            } else {
                try {
                    const parsed = JSON.parse(req.body);
                    txnId = parsed.txn || parsed.TxnID;
                    credential = parsed.credential || parsed.Credential;
                } catch (e) { }
            }
        } else if (typeof req.body === 'object') {
            txnId = req.body.txn || req.body.TxnID;
            credential = req.body.credential || req.body.Credential;
        }

        if (!txnId || !credential) {
            return res.status(400).type('application/xml').send(`
        <Response>
          <TxnID>${sanitizeXML(txnId || 'unknown')}</TxnID>
          <ResponseCode>400</ResponseCode>
          <ResponseMsg>Invalid request format</ResponseMsg>
        </Response>
      `.trim());
        }

        const session = sessions.get(txnId);
        if (!session) {
            return res.status(404).type('application/xml').send(`
        <Response>
          <TxnID>${sanitizeXML(txnId)}</TxnID>
          <ResponseCode>404</ResponseCode>
          <ResponseMsg>Session not found</ResponseMsg>
        </Response>
      `.trim());
        }

        // Verify SD-JWT
        // SECURITY: Explicitly require and pass UIDAI_PUBLIC_KEY to enforce signature validation.
        // Failing to pass a valid public key results in a critical bypass of the authentication check.
        const publicKey = process.env.UIDAI_PUBLIC_KEY;
        if (!publicKey) {
            console.error('CRITICAL SECURITY ERROR: UIDAI_PUBLIC_KEY is not configured. Rejecting verification.');
            return res.status(500).type('application/xml').send(`
        <Response>
          <TxnID>${txnId}</TxnID>
          <ResponseCode>500</ResponseCode>
          <ResponseMsg>Server configuration error</ResponseMsg>
        </Response>
      `.trim());
        }

        const verificationResult = verifySDJWT(credential, publicKey);

        if (!verificationResult.valid || !verificationResult.signatureValid) {
            console.warn(`Invalid credential or signature for txnId: ${txnId}`);
            return res.status(401).type('application/xml').send(`
        <Response>
          <TxnID>${txnId}</TxnID>
          <ResponseCode>401</ResponseCode>
          <ResponseMsg>Invalid credential signature</ResponseMsg>
        </Response>
      `.trim());
        }

        const visitorData = extractVisitorData(verificationResult.claims);

        // Update session
        session.status = 'verified';
        session.verifiedData = visitorData;
        session.verifiedAt = new Date().toISOString();
        session.rawCredential = credential;

        // Combine with context
        const fullVisitorData = {
            ...visitorData,
            ...(session.context || {}),
            checkInTime: session.verifiedAt
        };

        // Sync to Google Sheets and send email
        if (process.env.GOOGLE_SHEET_URL) {
            syncToGoogleSheets(fullVisitorData).catch(err => {
                console.error('Google Sheets sync failed:', err);
            });
        }

        // Emit Socket.io event
        const io = req.app.get('io');
        if (io) {
            io.emit(`visit_verified:${txnId}`, {
                txnId,
                visitor: fullVisitorData,
                verifiedAt: session.verifiedAt
            });

            io.emit('visit_verified', {
                txnId,
                visitor: fullVisitorData,
                verifiedAt: session.verifiedAt
            });
        }

        res.status(200).type('application/xml').send(`
      <Response>
        <TxnID>${sanitizeXML(txnId)}</TxnID>
        <ResponseCode>200</ResponseCode>
        <ResponseMsg>Success</ResponseMsg>
      </Response>
    `.trim());

    } catch (error) {
        console.error('Callback processing error:', error);
        res.status(500).type('application/xml').send(`
      <Response>
        <TxnID>unknown</TxnID>
        <ResponseCode>500</ResponseCode>
        <ResponseMsg>Internal server error</ResponseMsg>
      </Response>
    `.trim());
    }
});

/**
 * POST /api/mock-callback
 * Development endpoint to simulate Aadhaar app callback
 */
router.post('/mock-callback', express.json(), async (req, res) => {
    const { txnId, name, mobile, photo } = req.body;

    if (!txnId) {
        return res.status(400).json({ error: 'txnId is required' });
    }

    const session = sessions.get(txnId);
    if (!session) {
        return res.status(404).json({ error: 'Session not found' });
    }

    // Create mock visitor data
    const visitorData = {
        name: name || 'Test Visitor',
        mobile: mobile || '9876543210',
        photo: photo || null,
        localName: null,
        email: null
    };

    // Update session
    session.status = 'verified';
    session.verifiedData = visitorData;
    session.verifiedAt = new Date().toISOString();

    // Combine with context
    const fullVisitorData = {
        ...visitorData,
        ...(session.context || {}),
        checkInTime: session.verifiedAt
    };

    // Sync to Google Sheets (if configured)
    if (process.env.GOOGLE_SHEET_URL) {
        try {
            await syncToGoogleSheets(fullVisitorData);
            console.log('Synced to Google Sheets');
        } catch (err) {
            console.error('Google Sheets sync failed:', err);
        }
    }

    // Emit Socket.io event
    const io = req.app.get('io');
    if (io) {
        io.emit(`visit_verified:${txnId}`, {
            txnId,
            visitor: fullVisitorData,
            verifiedAt: session.verifiedAt
        });

        io.emit('visit_verified', {
            txnId,
            visitor: fullVisitorData,
            verifiedAt: session.verifiedAt
        });
    }

    res.json({
        success: true,
        message: 'Mock verification complete',
        txnId,
        visitor: fullVisitorData
    });
});

/**
 * Sync visitor data to Google Sheets (triggers email from Apps Script)
 */
async function syncToGoogleSheets(visitorData) {
    const sheetUrl = process.env.GOOGLE_SHEET_URL;
    if (!sheetUrl) {
        console.log('Google Sheet URL not configured, skipping sync');
        return;
    }

    const payload = {
        id: new Date().toISOString(),
        name: visitorData.name || '',
        email: visitorData.email || '',
        mobileNumber: visitorData.mobile || '',
        company: visitorData.companyName || '',
        purpose: visitorData.purpose || 'Business Visit',
        host: visitorData.hostName || '',
        hostEmail: visitorData.hostEmail || '',
        branchLocation: visitorData.branchName || '',
        checkInTime: visitorData.checkInTime || new Date().toISOString(),
        verifiedViaAadhaar: true
    };

    const params = new URLSearchParams({ payload: JSON.stringify(payload) });

    const response = await fetch(sheetUrl, {
        method: 'POST',
        body: params,
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        }
    });

    const result = await response.json();

    if (result.status !== 'success') {
        throw new Error(result.message || 'Unknown error from Google Apps Script');
    }

    return result;
}

/**
 * POST /api/manual-checkin
 * Manual check-in without Aadhaar verification
 */
router.post('/manual-checkin', express.json(), async (req, res) => {
    try {
        const { name, mobile, email, designation, branchId, branchName, hostId, hostName, hostEmail, companyName, purpose } = req.body;

        if (!name || !branchId || !hostId) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['name', 'branchId', 'hostId']
            });
        }

        const visitorData = {
            id: new Date().toISOString(),
            name,
            mobile: mobile || '',
            email: email || '',
            designation: designation || '',
            branchId,
            branchName: branchName || config.branches.find(b => b.id === branchId)?.name || '',
            hostId,
            hostName: hostName || config.employees.find(e => e.id === hostId)?.name || '',
            hostEmail: hostEmail || config.employees.find(e => e.id === hostId)?.email || '',
            companyName: companyName || '',
            purpose: purpose || 'Business Visit',
            checkInTime: new Date().toISOString(),
            verifiedViaAadhaar: false
        };

        // Sync to Google Sheets
        if (process.env.GOOGLE_SHEET_URL) {
            try {
                await syncToGoogleSheets(visitorData);
                console.log('Manual check-in synced to Google Sheets');
            } catch (err) {
                console.error('Google Sheets sync failed:', err);
            }
        }

        // Emit socket event
        const io = req.app.get('io');
        if (io) {
            io.emit('manual_checkin', { visitor: visitorData });
        }

        res.json({
            success: true,
            message: 'Check-in complete',
            visitor: visitorData
        });

    } catch (error) {
        console.error('Manual check-in error:', error);
        res.status(500).json({ error: 'Check-in failed', message: error.message });
    }
});

/**
 * POST /api/ocr-extract
 * Extract data from business card image using Gemini AI
 */
router.post('/ocr-extract', express.json({ limit: '10mb' }), async (req, res) => {
    const timestamp = new Date().toISOString();
    console.log(`\n${'='.repeat(60)}`);
    console.log(`[OCR] 📷 OCR Request received at ${timestamp}`);

    try {
        const { image } = req.body;

        if (!image) {
            console.log('[OCR] ❌ No image provided in request');
            return res.status(400).json({ error: 'No image provided' });
        }

        console.log(`[OCR] 📦 Image received, size: ${(image.length / 1024).toFixed(2)} KB`);

        const geminiApiKey = process.env.GEMINI_API_KEY;

        if (!geminiApiKey) {
            console.log('[OCR] ⚠️ GEMINI_API_KEY not configured');
            return res.json({
                success: false,
                message: 'OCR not configured (GEMINI_API_KEY required)',
                extracted: null
            });
        }

        console.log(`[OCR] 🔑 API Key found: ${geminiApiKey.substring(0, 10)}...`);

        // Extract base64 data
        const base64Data = image.includes(',') ? image.split(',')[1] : image;
        console.log(`[OCR] 🔄 Base64 data length: ${base64Data.length} chars`);

        // Determine MIME type
        let mimeType = 'image/jpeg';
        if (image.includes('data:image/png')) mimeType = 'image/png';
        else if (image.includes('data:image/webp')) mimeType = 'image/webp';
        console.log(`[OCR] 🖼️ Detected MIME type: ${mimeType}`);

        const prompt = `Analyze this business card or ID card image carefully. Extract the following information and return ONLY a valid JSON object:
{
  "name": "person's full name",
  "email": "email address if visible",
  "mobile": "phone/mobile number",
  "designation": "job title or designation",
  "company": "company or organization name"
}
Use null for any field that cannot be found. Do not include any other text, only the JSON object.`;

        console.log('[OCR] 🚀 Calling Gemini API...');

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [
                        { text: prompt },
                        { inline_data: { mime_type: mimeType, data: base64Data } }
                    ]
                }],
                generationConfig: {
                    temperature: 0.1,
                    maxOutputTokens: 1000
                }
            })
        });

        console.log(`[OCR] 📥 Gemini API response status: ${response.status}`);

        const data = await response.json();

        // Log full response for debugging
        console.log('[OCR] 📋 Gemini API response:', JSON.stringify(data, null, 2).substring(0, 500) + '...');

        if (data.error) {
            console.log(`[OCR] ❌ Gemini API error: ${data.error.message}`);
            return res.json({
                success: false,
                message: `Gemini API error: ${data.error.message}`,
                extracted: null
            });
        }

        if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
            let text = data.candidates[0].content.parts[0].text;
            console.log(`[OCR] 📝 Raw response text: ${text.substring(0, 200)}...`);

            // Extract JSON from response (handle markdown code blocks)
            text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
            const jsonMatch = text.match(/\{[\s\S]*\}/);

            if (jsonMatch) {
                try {
                    const extracted = JSON.parse(jsonMatch[0]);
                    console.log('[OCR] ✅ Successfully extracted:', extracted);

                    return res.json({
                        success: true,
                        extracted: {
                            name: extracted.name || null,
                            email: extracted.email || null,
                            mobile: extracted.mobile || extracted.phone || null,
                            designation: extracted.designation || extracted.title || null,
                            company: extracted.company || null
                        }
                    });
                } catch (parseError) {
                    console.log(`[OCR] ❌ JSON parse error: ${parseError.message}`);
                    console.log(`[OCR] Raw JSON: ${jsonMatch[0]}`);
                }
            } else {
                console.log('[OCR] ⚠️ No JSON found in response');
            }
        } else {
            console.log('[OCR] ⚠️ Unexpected response structure');
        }

        console.log('[OCR] ❌ Could not extract data from response');
        res.json({
            success: false,
            message: 'Could not extract data from image',
            extracted: null
        });

    } catch (error) {
        console.log(`[OCR] ❌ Exception: ${error.message}`);
        console.log(`[OCR] Stack: ${error.stack}`);
        res.status(500).json({
            success: false,
            error: 'Extraction failed',
            message: error.message
        });
    } finally {
        console.log(`${'='.repeat(60)}\n`);
    }
});

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        activeSessions: sessions.size,
        hasPrivateKey: !!privateKey,
        hasGoogleSheetUrl: !!process.env.GOOGLE_SHEET_URL,
        branchCount: config.branches.length,
        employeeCount: config.employees.length
    });
});

module.exports = router;
