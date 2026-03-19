// Callback endpoint for Aadhaar verification
// This is called when user completes verification in their Aadhaar app
const { verifySDJWT, extractVisitorData } = require('../utils/sd-jwt-verifier');

// Access shared session store
const sessions = global.sessions || (global.sessions = {});

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { txn_id, credential, error } = req.body;

        console.log('Callback received for txn:', txn_id);

        if (error) {
            console.error('Verification error from UIDAI:', error);
            sessions[txn_id] = {
                ...sessions[txn_id],
                status: 'failed',
                error: error
            };
            return res.json({ status: 'error', message: error });
        }

        if (!credential) {
            return res.status(400).json({ error: 'No credential provided' });
        }

        // Verify and extract data from SD-JWT
        const publicKey = process.env.UIDAI_PUBLIC_KEY;
        if (!publicKey) {
            console.error('Security Error: UIDAI_PUBLIC_KEY not configured');
            return res.status(500).json({ error: 'Server misconfiguration: Public key missing' });
        }

        const verified = verifySDJWT(credential, publicKey);

        if (!verified.valid || verified.signatureValid === false) {
            console.error('Security Error: Invalid SD-JWT signature or format');
            sessions[txn_id] = {
                ...sessions[txn_id],
                status: 'failed',
                error: 'Invalid credential signature'
            };
            return res.status(401).json({ status: 'error', message: 'Invalid credential signature' });
        }

        // Use claims instead of disclosures to extract visitor data to match verifier API
        const visitorData = extractVisitorData(verified.claims);

        // Update session with verified data
        const session = sessions[txn_id] || {};
        sessions[txn_id] = {
            ...session,
            status: 'verified',
            verificationType: 'aadhaar',
            visitorData,
            verifiedAt: new Date().toISOString()
        };

        console.log('Verification successful for:', visitorData.name);

        // Sync to Google Sheets
        const googleSheetUrl = process.env.GOOGLE_SHEET_URL;
        if (googleSheetUrl) {
            try {
                const payload = {
                    name: visitorData.name,
                    mobile: visitorData.mobile || '',
                    email: '',
                    company: session.company || '',
                    purpose: session.purpose || '',
                    hostName: session.hostName || '',
                    hostEmail: session.hostEmail || '',
                    branchName: session.branchName || '',
                    verifiedViaAadhaar: true,
                    timestamp: new Date().toISOString()
                };

                await fetch(googleSheetUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                console.log('Google Sheets sync successful');
            } catch (syncError) {
                console.error('Google Sheets sync error:', syncError);
            }
        }

        res.json({
            status: 'success',
            txn_id,
            message: 'Verification successful'
        });

    } catch (error) {
        console.error('Callback error:', error);
        res.status(500).json({ error: 'Callback processing failed', message: error.message });
    }
};
