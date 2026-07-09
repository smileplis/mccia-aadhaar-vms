// Session status endpoint - replaces WebSocket for Vercel
// Uses in-memory storage (for production, use Vercel KV or Redis)

// Simple in-memory session store
// Note: In production, use Vercel KV: https://vercel.com/docs/storage/vercel-kv
const sessions = global.sessions || (global.sessions = {});

module.exports = async (req, res) => {
    const { txnId } = req.query;

    if (!txnId) {
        return res.status(400).json({ error: 'Transaction ID required' });
    }

    // Security check: Prevent prototype pollution / property injection via txnId
    if (['__proto__', 'constructor', 'prototype'].includes(txnId)) {
        return res.status(400).json({ error: 'Invalid Transaction ID' });
    }

    if (req.method === 'GET') {
        // Get session status (for polling)
        const session = sessions[txnId];

        if (!session) {
            return res.json({
                txnId,
                status: 'pending',
                message: 'Session not found or still pending'
            });
        }

        return res.json({
            txnId,
            status: session.status,
            visitorData: session.visitorData || null,
            verificationType: session.verificationType || null,
            verifiedAt: session.verifiedAt || null
        });
    }

    if (req.method === 'POST') {
        // Update session status (called by callback)

        // Authorization check: prevent unauthorized state updates
        const authHeader = req.headers.authorization;
        const expectedToken = process.env.INTERNAL_API_KEY;
        if (!expectedToken || authHeader !== `Bearer ${expectedToken}`) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { status, visitorData, verificationType } = req.body;

        sessions[txnId] = {
            ...sessions[txnId],
            status,
            visitorData,
            verificationType,
            verifiedAt: new Date().toISOString()
        };

        return res.json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
};

// Export for use in other endpoints
module.exports.sessions = sessions;
