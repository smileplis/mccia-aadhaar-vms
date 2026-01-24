// Main index API endpoint - serves the kiosk UI
const fs = require('fs');
const path = require('path');

module.exports = (req, res) => {
    // Read the EJS template and convert to basic HTML
    const templatePath = path.join(process.cwd(), 'views', 'index.ejs');

    if (!fs.existsSync(templatePath)) {
        return res.status(500).send('Template not found');
    }

    let html = fs.readFileSync(templatePath, 'utf8');

    // Replace EJS variables with actual values
    const callbackUrl = process.env.CALLBACK_URL || `https://${req.headers.host}/api/callback`;

    html = html.replace(/<%= title %>/g, 'MCCIA Visitor Management');
    html = html.replace(/<%= callbackUrl %>/g, callbackUrl);

    // Set content type and send
    res.setHeader('Content-Type', 'text/html');
    res.status(200).send(html);
};
