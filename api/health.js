// Health check endpoint
module.exports = (req, res) => {
    res.json({
        status: 'ok',
        service: 'MCCIA Visitor Management System',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
};
