// Manual check-in API endpoint
const { v4: uuidv4 } = require('uuid');

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const {
            name, mobile, email, designation, company,
            branchId, branchName, hostName, hostEmail, purpose
        } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }

        const txnId = uuidv4();
        const timestamp = new Date().toISOString();

        // Sync to Google Sheets
        const googleSheetUrl = process.env.GOOGLE_SHEET_URL;
        if (googleSheetUrl) {
            try {
                const payload = {
                    name,
                    mobile: mobile || '',
                    email: email || '',
                    designation: designation || '',
                    company: company || '',
                    purpose: purpose || '',
                    hostName: hostName || '',
                    hostEmail: hostEmail || '',
                    branchName: branchName || '',
                    verifiedViaAadhaar: false,
                    timestamp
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
            success: true,
            txnId,
            status: 'verified',
            verificationType: 'manual'
        });

    } catch (error) {
        console.error('Manual check-in error:', error);
        res.status(500).json({ error: 'Failed to process check-in', message: error.message });
    }
};
