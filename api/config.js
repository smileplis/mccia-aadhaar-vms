// Config API endpoint
const fs = require('fs');
const path = require('path');

module.exports = (req, res) => {
    try {
        const configPath = path.join(process.cwd(), 'data', 'config.json');
        const configData = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        res.json(configData);
    } catch (error) {
        console.error('Error loading config:', error);
        res.status(500).json({ error: 'Failed to load config' });
    }
};
