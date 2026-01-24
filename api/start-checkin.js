// Start check-in API endpoint
const { v4: uuidv4 } = require('uuid');
const { generateQRSession } = require('../utils/aadhaar-compression');

// Access shared session store
const sessions = global.sessions || (global.sessions = {});

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { branchId, branchName, hostName, hostEmail, company, purpose } = req.body;
        const txnId = uuidv4();

        // Auto-detect callback URL from request headers
        const host = req.headers.host || 'localhost:3000';
        const protocol = host.includes('localhost') ? 'http' : 'https';
        const callbackUrl = process.env.CALLBACK_URL || `${protocol}://${host}/api/callback`;

        // Generate QR session data
        const qrData = generateQRSession({
            txnId,
            callbackUrl,
            scopes: ['name', 'dob', 'gender', 'mobile']
        });

        // Store session with visitor context (for syncing later)
        sessions[txnId] = {
            txnId,
            status: 'pending',
            branchId,
            branchName,
            hostName,
            hostEmail,
            company,
            purpose,
            createdAt: new Date().toISOString()
        };

        console.log('Session created:', txnId);

        res.json({
            success: true,
            txnId,
            qrData,
            status: 'pending',
            // Tell frontend to poll this endpoint for updates
            statusUrl: `/api/session-status?txnId=${txnId}`
        });

    } catch (error) {
        console.error('Start check-in error:', error);
        res.status(500).json({ error: 'Failed to start check-in', message: error.message });
    }
};
