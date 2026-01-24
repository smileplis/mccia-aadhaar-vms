// Start check-in API endpoint
const { v4: uuidv4 } = require('uuid');
const { generateQRSession } = require('../utils/aadhaar-compression');

// In-memory session store (in production, use Redis/DB)
const sessions = {};

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { branchId, branchName, hostName, hostEmail, company, purpose } = req.body;
        const txnId = uuidv4();

        const callbackUrl = process.env.CALLBACK_URL || `https://${req.headers.host}/api/callback`;

        // Generate QR session data
        const qrData = generateQRSession({
            txnId,
            callbackUrl,
            scopes: ['name', 'dob', 'gender', 'mobile']
        });

        // Store session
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

        res.json({
            success: true,
            txnId,
            qrData,
            status: 'pending'
        });

    } catch (error) {
        console.error('Start check-in error:', error);
        res.status(500).json({ error: 'Failed to start check-in', message: error.message });
    }
};

// Export sessions for use in other endpoints
module.exports.sessions = sessions;
